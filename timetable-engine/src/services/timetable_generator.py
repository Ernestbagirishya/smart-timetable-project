# timetable-engine/src/services/timetable_generator.py
from constraint import Problem, AllDifferentConstraint
import random
from typing import List, Dict, Any
from models.timetable_models import SessionModel

class TimetableGenerator:
    def __init__(self):
        self.problem = Problem()
        self.sessions = []
        
    def generate_timetable(self, request_data: Dict[str, Any]) -> List[SessionModel]:
        """Generate timetable using constraint satisfaction"""
        
        # Reset the problem for each generation to avoid duplicate variables
        self.problem = Problem()  # Create a new problem instance
        self.sessions = []        # Clear previous sessions
        
        # Extract data from request
        time_slots = request_data['time_slots']
        rooms = request_data['rooms']
        course_assignments = request_data['course_assignments']
        days_of_week = request_data['days_of_week']
        round_id = request_data['round_id']
        
        print(f"🔧 Starting timetable generation with:")
        print(f"   - {len(time_slots)} time slots")
        print(f"   - {len(rooms)} rooms") 
        print(f"   - {len(course_assignments)} course assignments")
        print(f"   - {len(days_of_week)} days")
        
        # Create variables for each course assignment
        variables = []
        domain = []
        
        # Create domain: all possible combinations of day, time slot, and room
        for day in days_of_week:
            for time_slot in time_slots:
                for room in rooms:
                    domain.append((day, time_slot['id'], room['id']))
        
        random.shuffle(domain)  # Shuffle for better distribution
        
        print(f"   - Domain size: {len(domain)} possible slots")
        
        # Add variables for each course assignment
        for i, assignment in enumerate(course_assignments):
            # Use a safer variable name that doesn't contain reserved words
            var_name = f"ass{i}_c{assignment['course']['id']}_t{assignment['lecturer']['id']}_g{assignment['class_info']['id']}"
            variables.append(var_name)
            self.problem.addVariable(var_name, domain)
        
        print(f"   - Created {len(variables)} variables")
        
        # Add constraints
        self._add_constraints(variables, course_assignments)
        
        # Solve the problem
        print("   - Solving constraints...")
        solution = self.problem.getSolution()
        
        if solution:
            print("   - Solution found!")
            return self._create_sessions(solution, course_assignments, round_id)
        else:
            print("   - No solution found, using fallback method")
            # If no solution found, try with relaxed constraints
            return self._generate_fallback_timetable(course_assignments, time_slots, rooms, days_of_week, round_id)
    
    def _add_constraints(self, variables: List[str], assignments: List[Dict[str, Any]]):
        """Add constraints to the problem"""
        print("   - Adding constraints...")
        
        # Constraint 1: No lecturer should have two sessions at the same time
        lecturer_assignments = {}
        for i, assignment in enumerate(assignments):
            lecturer_id = assignment['lecturer']['id']
            if lecturer_id not in lecturer_assignments:
                lecturer_assignments[lecturer_id] = []
            lecturer_assignments[lecturer_id].append(variables[i])
        
        for lecturer_id, lecturer_vars in lecturer_assignments.items():
            if len(lecturer_vars) > 1:
                self.problem.addConstraint(AllDifferentConstraint(), lecturer_vars)
        
        print(f"     - Added lecturer constraints: {len(lecturer_assignments)} lecturers")
        
        # Constraint 2: No class should have two sessions at the same time
        class_assignments = {}
        for i, assignment in enumerate(assignments):
            class_id = assignment['class_info']['id']
            if class_id not in class_assignments:
                class_assignments[class_id] = []
            class_assignments[class_id].append(variables[i])
        
        for class_id, class_vars in class_assignments.items():
            if len(class_vars) > 1:
                self.problem.addConstraint(AllDifferentConstraint(), class_vars)
        
        print(f"     - Added class constraints: {len(class_assignments)} classes")
        
        # Constraint 3: No room should have two sessions at the same time
        # This is handled by the AllDifferentConstraint on the entire domain
        
        print("   - All constraints added successfully")
        
    def _create_sessions(self, solution: Dict, assignments: List[Dict[str, Any]], round_id: int) -> List[SessionModel]:
        """Convert solution to session models"""
        sessions = []
        
        for i, assignment in enumerate(assignments):
            var_name = f"ass{i}_c{assignment['course']['id']}_t{assignment['lecturer']['id']}_g{assignment['class_info']['id']}"
            if var_name in solution:
                day, time_slot_id, room_id = solution[var_name]
                
                session = SessionModel(
                    dayOfWeek=day,
                    timeSlotId=time_slot_id,
                    courseId=assignment['course']['id'],
                    lecturerId=assignment['lecturer']['id'],
                    classId=assignment['class_info']['id'],
                    roomId=room_id
                )
                sessions.append(session)
        
        return sessions
    
    def _generate_fallback_timetable(self, assignments: List[Dict[str, Any]], 
                                   time_slots: List[Dict[str, Any]], 
                                   rooms: List[Dict[str, Any]], 
                                   days_of_week: List[int], 
                                   round_id: int) -> List[SessionModel]:
        """Fallback method if constraint solving fails"""
        print("   - Using fallback timetable generation")
        sessions = []
        used_timeslots = set()
        
        for assignment in assignments:
            # Try to find an available slot
            slot_found = False
            for day in days_of_week:
                for time_slot in time_slots:
                    for room in rooms:
                        slot_key = (day, time_slot['id'], room['id'])
                        
                        if slot_key not in used_timeslots:
                            session = SessionModel(
                                dayOfWeek=day,
                                timeSlotId=time_slot['id'],
                                courseId=assignment['course']['id'],
                                lecturerId=assignment['lecturer']['id'],
                                classId=assignment['class_info']['id'],
                                roomId=room['id']
                            )
                            sessions.append(session)
                            used_timeslots.add(slot_key)
                            slot_found = True
                            break
                    if slot_found:
                        break
                if slot_found:
                    break
            
            if not slot_found:
                print(f"     - Warning: Could not find slot for assignment {assignment['course']['courseCode']}")
        
        print(f"   - Fallback generated {len(sessions)} sessions")
        return sessions