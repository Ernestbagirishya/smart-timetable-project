// backend/src/controllers/assignment.controller.ts
import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { checkDepartmentAccess } from '../middleware/department.middleware';
import prisma from '../utils/database';
import { assignmentCreateSchema } from '../schemas/assignment';

export const getDepartmentAssignments = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const departmentId = req.user.departmentId!;

    const assignments = await prisma.courseAssignment.findMany({
      where: {
        course: { departmentId }
      },
      include: {
        course: { select: { courseCode: true, courseName: true } },
        lecturer: { select: { fullName: true, email: true } },
        class: { select: { name: true, year: true } }
      },
      orderBy: { course: { courseCode: 'asc' } }
    });

    res.json(assignments);
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createAssignment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const departmentId = req.user.departmentId!;
    const parsedData = assignmentCreateSchema.safeParse(req.body);
    
    if (!parsedData.success) {
      return res.status(400).json({ message: 'Invalid input data', errors: parsedData.error.issues });
    }

    const { courseId, lecturerId, classId } = parsedData.data;

    // Verify all resources belong to HOD's department
    const [course, lecturer, class_] = await Promise.all([
      prisma.course.findUnique({ where: { id: courseId } }),
      prisma.user.findUnique({ where: { id: lecturerId } }),
      prisma.class.findUnique({ where: { id: classId } })
    ]);

    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (!lecturer) return res.status(404).json({ message: 'Lecturer not found' });
    if (!class_) return res.status(404).json({ message: 'Class not found' });

    checkDepartmentAccess(course.departmentId, departmentId);
    if (lecturer.departmentId !== departmentId) {
      return res.status(403).json({ message: 'Lecturer does not belong to your department' });
    }
    checkDepartmentAccess(class_.departmentId, departmentId);

    // Check if assignment already exists
    const existingAssignment = await prisma.courseAssignment.findFirst({
      where: { courseId, lecturerId, classId },
    });

    if (existingAssignment) {
      return res.status(409).json({ message: 'This assignment already exists' });
    }

    const assignment = await prisma.courseAssignment.create({
      data: { courseId, lecturerId, classId },
      include: {
        course: true,
        lecturer: { select: { fullName: true } },
        class: true
      }
    });

    res.status(201).json({
      message: 'Course assignment created successfully',
      assignment,
    });
  } catch (error: any) {
    console.error('Create assignment error:', error);
    if (error.message.includes('Access denied')) {
      return res.status(403).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const deleteAssignment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const assignmentId = parseInt(req.params.id);
    const departmentId = req.user.departmentId!;

    if (isNaN(assignmentId)) {
      return res.status(400).json({ message: 'Invalid assignment ID' });
    }

    // Check if assignment exists and belongs to HOD's department
    const assignment = await prisma.courseAssignment.findUnique({
      where: { id: assignmentId },
      include: { course: true }
    });

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    checkDepartmentAccess(assignment.course.departmentId, departmentId);

    await prisma.courseAssignment.delete({
      where: { id: assignmentId },
    });

    res.json({ message: 'Assignment deleted successfully' });
  } catch (error: any) {
    console.error('Delete assignment error:', error);
    if (error.message.includes('Access denied')) {
      return res.status(403).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};