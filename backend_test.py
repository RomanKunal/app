import requests
import sys
import json
from datetime import datetime

class CollegeClubAPITester:
    def __init__(self, base_url="https://clubmgmt.preview.emergentagent.com"):
        self.base_url = base_url
        self.tokens = {}  # Store tokens for different users
        self.user_ids = {}  # Store user IDs for different users
        self.tests_run = 0
        self.tests_passed = 0
        self.created_items = {"events": [], "clubs": []}  # Track created items for cleanup

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, description=""):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   Description: {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error details: {error_detail}")
                except:
                    print(f"   Response text: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_authentication(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        # Test login with demo credentials
        demo_users = [
            {"email": "admin@college.edu", "password": "admin123", "role": "admin"},
            {"email": "dsw@college.edu", "password": "dsw123", "role": "dsw"},
            {"email": "student@college.edu", "password": "student123", "role": "student"},
            {"email": "alice.johnson@college.edu", "password": "password123", "role": "student"}
        ]
        
        for user in demo_users:
            success, response = self.run_test(
                f"Login as {user['role']}",
                "POST",
                "auth/login",
                200,
                data={"email": user["email"], "password": user["password"]},
                description=f"Login with {user['email']}"
            )
            
            if success and 'access_token' in response:
                self.tokens[user['role']] = response['access_token']
                self.user_ids[user['role']] = response['user']['id']
                print(f"   ✅ Token stored for {user['role']}")
            else:
                print(f"   ❌ Failed to get token for {user['role']}")
        
        # Test invalid login
        self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"email": "invalid@test.com", "password": "wrongpass"},
            description="Should fail with invalid credentials"
        )
        
        # Test get current user profile
        if 'student' in self.tokens:
            self.run_test(
                "Get Current User Profile",
                "GET",
                "auth/me",
                200,
                token=self.tokens['student'],
                description="Get authenticated user profile"
            )

    def test_events_endpoints(self):
        """Test events CRUD operations"""
        print("\n" + "="*50)
        print("TESTING EVENTS ENDPOINTS")
        print("="*50)
        
        # Test get all events (public endpoint)
        success, events_response = self.run_test(
            "Get All Events",
            "GET",
            "events",
            200,
            description="Get all events without authentication"
        )
        
        if success and 'events' in events_response:
            print(f"   Found {len(events_response['events'])} events")
            if events_response['events']:
                event_id = events_response['events'][0]['id']
                # Test get single event
                self.run_test(
                    "Get Single Event",
                    "GET",
                    f"events/{event_id}",
                    200,
                    description=f"Get event with ID: {event_id}"
                )
        
        # Test create event (admin only)
        if 'admin' in self.tokens:
            event_data = {
                "title": "Test Event",
                "description": "This is a test event created by automated testing",
                "date": "2024-12-25",
                "time": "18:00",
                "location": "Test Hall",
                "club": "Test Club",
                "image": ""
            }
            
            success, create_response = self.run_test(
                "Create Event (Admin)",
                "POST",
                "events",
                200,
                data=event_data,
                token=self.tokens['admin'],
                description="Admin creates a new event"
            )
            
            if success and 'id' in create_response:
                event_id = create_response['id']
                self.created_items['events'].append(event_id)
                
                # Test update event
                updated_data = event_data.copy()
                updated_data['title'] = "Updated Test Event"
                
                self.run_test(
                    "Update Event (Admin)",
                    "PUT",
                    f"events/{event_id}",
                    200,
                    data=updated_data,
                    token=self.tokens['admin'],
                    description="Admin updates the created event"
                )
        
        # Test create event as student (should fail)
        if 'student' in self.tokens:
            self.run_test(
                "Create Event (Student - Should Fail)",
                "POST",
                "events",
                403,
                data=event_data,
                token=self.tokens['student'],
                description="Student should not be able to create events"
            )
        
        # Test event registration (student)
        if 'student' in self.tokens and events_response.get('events'):
            event_id = events_response['events'][0]['id']
            self.run_test(
                "Register for Event (Student)",
                "POST",
                f"events/{event_id}/register",
                200,
                token=self.tokens['student'],
                description="Student registers for an event"
            )
            
            # Test save event
            self.run_test(
                "Save Event (Student)",
                "POST",
                f"events/{event_id}/save",
                200,
                token=self.tokens['student'],
                description="Student saves an event"
            )

    def test_clubs_endpoints(self):
        """Test clubs CRUD operations"""
        print("\n" + "="*50)
        print("TESTING CLUBS ENDPOINTS")
        print("="*50)
        
        # Test get all clubs
        if 'student' in self.tokens:
            success, clubs_response = self.run_test(
                "Get All Clubs",
                "GET",
                "clubs",
                200,
                token=self.tokens['student'],
                description="Get all clubs with authentication"
            )
            
            if success and clubs_response:
                print(f"   Found {len(clubs_response)} clubs")
                if clubs_response:
                    club_id = clubs_response[0]['id']
                    # Test get single club
                    self.run_test(
                        "Get Single Club",
                        "GET",
                        f"clubs/{club_id}",
                        200,
                        token=self.tokens['student'],
                        description=f"Get club with ID: {club_id}"
                    )
                    
                    # Test join club
                    self.run_test(
                        "Join Club (Student)",
                        "POST",
                        f"clubs/{club_id}/join",
                        200,
                        token=self.tokens['student'],
                        description="Student joins a club"
                    )
                    
                    # Test leave club
                    self.run_test(
                        "Leave Club (Student)",
                        "POST",
                        f"clubs/{club_id}/leave",
                        200,
                        token=self.tokens['student'],
                        description="Student leaves a club"
                    )
        
        # Test create club (admin only)
        if 'admin' in self.tokens:
            club_data = {
                "name": "Test Club",
                "description": "This is a test club created by automated testing",
                "category": "Technology",
                "color": "from-blue-500 to-cyan-500",
                "logo": ""
            }
            
            success, create_response = self.run_test(
                "Create Club (Admin)",
                "POST",
                "clubs",
                200,
                data=club_data,
                token=self.tokens['admin'],
                description="Admin creates a new club"
            )
            
            if success and 'id' in create_response:
                club_id = create_response['id']
                self.created_items['clubs'].append(club_id)
                
                # Test update club
                updated_data = club_data.copy()
                updated_data['name'] = "Updated Test Club"
                
                self.run_test(
                    "Update Club (Admin)",
                    "PUT",
                    f"clubs/{club_id}",
                    200,
                    data=updated_data,
                    token=self.tokens['admin'],
                    description="Admin updates the created club"
                )

    def test_admin_endpoints(self):
        """Test admin-specific endpoints"""
        print("\n" + "="*50)
        print("TESTING ADMIN ENDPOINTS")
        print("="*50)
        
        # Test get students (admin only)
        if 'admin' in self.tokens:
            success, students_response = self.run_test(
                "Get Students (Admin)",
                "GET",
                "admin/students",
                200,
                token=self.tokens['admin'],
                description="Admin gets list of all students"
            )
            
            if success and 'students' in students_response and students_response['students']:
                student_id = students_response['students'][0]['id']
                
                # Test block student
                self.run_test(
                    "Block Student (Admin)",
                    "PUT",
                    f"admin/students/{student_id}/block",
                    200,
                    token=self.tokens['admin'],
                    description="Admin blocks a student"
                )
                
                # Test unblock student
                self.run_test(
                    "Unblock Student (Admin)",
                    "PUT",
                    f"admin/students/{student_id}/unblock",
                    200,
                    token=self.tokens['admin'],
                    description="Admin unblocks a student"
                )
        
        # Test DSW-only endpoints
        if 'dsw' in self.tokens:
            self.run_test(
                "Get Admins (DSW)",
                "GET",
                "admin/admins",
                200,
                token=self.tokens['dsw'],
                description="DSW gets list of all admins"
            )
        
        # Test unauthorized access
        if 'student' in self.tokens:
            self.run_test(
                "Get Students (Student - Should Fail)",
                "GET",
                "admin/students",
                403,
                token=self.tokens['student'],
                description="Student should not access admin endpoints"
            )

    def test_role_based_access(self):
        """Test role-based access control"""
        print("\n" + "="*50)
        print("TESTING ROLE-BASED ACCESS CONTROL")
        print("="*50)
        
        # Test various role restrictions
        test_cases = [
            ("student", "POST", "events", 403, "Student cannot create events"),
            ("student", "POST", "clubs", 403, "Student cannot create clubs"),
            ("student", "GET", "admin/students", 403, "Student cannot access admin endpoints"),
            ("admin", "GET", "admin/admins", 403, "Admin cannot access DSW-only endpoints"),
        ]
        
        for role, method, endpoint, expected_status, description in test_cases:
            if role in self.tokens:
                self.run_test(
                    f"Access Control: {description}",
                    method,
                    endpoint,
                    expected_status,
                    token=self.tokens[role],
                    description=description
                )

    def cleanup_created_items(self):
        """Clean up items created during testing"""
        print("\n" + "="*50)
        print("CLEANING UP CREATED ITEMS")
        print("="*50)
        
        # Delete created events
        if 'admin' in self.tokens:
            for event_id in self.created_items['events']:
                self.run_test(
                    f"Delete Event {event_id}",
                    "DELETE",
                    f"events/{event_id}",
                    200,
                    token=self.tokens['admin'],
                    description="Cleanup: Delete created event"
                )
            
            # Delete created clubs
            for club_id in self.created_items['clubs']:
                self.run_test(
                    f"Delete Club {club_id}",
                    "DELETE",
                    f"clubs/{club_id}",
                    200,
                    token=self.tokens['admin'],
                    description="Cleanup: Delete created club"
                )

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting College Club Management System API Tests")
        print(f"Testing against: {self.base_url}")
        
        try:
            self.test_authentication()
            self.test_events_endpoints()
            self.test_clubs_endpoints()
            self.test_admin_endpoints()
            self.test_role_based_access()
            self.cleanup_created_items()
            
        except Exception as e:
            print(f"\n❌ Test suite failed with error: {str(e)}")
        
        # Print final results
        print("\n" + "="*60)
        print("FINAL TEST RESULTS")
        print("="*60)
        print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            failed_tests = self.tests_run - self.tests_passed
            print(f"⚠️  {failed_tests} test(s) failed")
            return 1

def main():
    tester = CollegeClubAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())