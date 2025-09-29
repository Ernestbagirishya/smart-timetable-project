import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import prisma from '../utils/database';
import { specialCaseCreateSchema } from '../schemas/specialCase';

export const createSpecialCase = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const studentId = req.user.userId;
    const parsedData = specialCaseCreateSchema.safeParse(req.body);
    
    if (!parsedData.success) {
      return res.status(400).json({ message: 'Invalid input data', errors: parsedData.error.issues });
    }

    const { type, courseId, description, evidence } = parsedData.data;

    // Verify student is enrolled in this course
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: { class: { include: { courses: true } } }
    });

    if (!student || !student.class) {
      return res.status(400).json({ message: 'Student not assigned to any class' });
    }

    const isCourseInClass = student.class.courses.some(course => course.id === courseId);
    if (!isCourseInClass) {
      return res.status(400).json({ message: 'You are not enrolled in this course' });
    }

    const specialCase = await prisma.specialCase.create({
      data: {
        studentId,
        courseId,
        type,
        description,
        evidence,
        status: 'PENDING'
      },
      include: {
        course: { select: { courseCode: true, courseName: true } },
        student: { select: { fullName: true, registrationNumber: true } }
      }
    });

    res.status(201).json({
      message: 'Special case submitted successfully',
      specialCase,
    });
  } catch (error) {
    console.error('Create special case error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getStudentSpecialCases = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const studentId = req.user.userId;

    const specialCases = await prisma.specialCase.findMany({
      where: { studentId },
      include: {
        course: { select: { courseCode: true, courseName: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(specialCases);
  } catch (error) {
    console.error('Get student special cases error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getCourseSpecialCases = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const lecturerId = req.user.userId;
    const courseId = parseInt(req.params.courseId);

    if (isNaN(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    // Verify lecturer teaches this course
    const assignment = await prisma.courseAssignment.findFirst({
      where: { courseId, lecturerId }
    });

    if (!assignment) {
      return res.status(403).json({ message: 'You do not teach this course' });
    }

    const specialCases = await prisma.specialCase.findMany({
      where: { courseId },
      include: {
        student: { select: { fullName: true, registrationNumber: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(specialCases);
  } catch (error) {
    console.error('Get course special cases error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};