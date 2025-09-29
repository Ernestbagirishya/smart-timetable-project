import { Request, Response } from 'express';
import prisma from '../utils/database';
import { hashPassword } from '../utils/auth';
import { studentRegisterSchema } from '../schemas/student';

export const registerStudent = async (req: Request, res: Response) => {
  try {
    const parsedData = studentRegisterSchema.safeParse(req.body);
    if (!parsedData.success) {
      return res.status(400).json({ message: 'Invalid input data', errors: parsedData.error.issues });
    }

    const { username, password, fullName, email, registrationNumber, departmentId, classId } = parsedData.data;

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { 
        OR: [
          { username }, 
          { email }, 
          { registrationNumber }  // This will now work after schema update
        ] 
      },
    });

    if (existingUser) {
      return res.status(409).json({ message: 'User with this username, email or registration number already exists' });
    }

    // Verify department and class exist and match
    const department = await prisma.department.findUnique({ where: { id: departmentId } });
    const class_ = await prisma.class.findUnique({ where: { id: classId } });

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }
    if (!class_ || class_.departmentId !== departmentId) {
      return res.status(400).json({ message: 'Class not found or does not belong to the selected department' });
    }

    // Create student
    const student = await prisma.user.create({
      data: {
        username,
        password: await hashPassword(password),
        fullName,
        email,
        registrationNumber,  // This will now work after schema update
        role: 'STUDENT',
        departmentId,
        classId,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        registrationNumber: true,  // This will now work after schema update
        role: true,
        department: true,
        class: true,
        createdAt: true
      }
    });

    res.status(201).json({
      message: 'Student registered successfully',
      student,
    });
  } catch (error) {
    console.error('Student registration error:', error);
    res.status(500).json({ message: 'Internal server error during registration' });
  }
};

export const getStudentTimetable = async (req: Request, res: Response) => {
  try {
    const studentId = parseInt(req.params.studentId);
    const roundId = parseInt(req.params.roundId);
    
    if (isNaN(studentId) || isNaN(roundId)) {
      return res.status(400).json({ message: 'Invalid student ID or round ID' });
    }

    // Get student's class
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { classId: true }
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Handle case where student might not have a class assigned
    if (!student.classId) {
      return res.status(400).json({ message: 'Student is not assigned to any class' });
    }

    const sessions = await prisma.session.findMany({
      where: { 
        roundId,
        classId: student.classId 
      },
      include: {
        timeSlot: true,
        course: { select: { courseCode: true, courseName: true } },
        lecturer: { select: { fullName: true } },
        room: { select: { roomId: true, roomName: true } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { timeSlot: { startTime: 'asc' } }],
    });

    res.json(sessions);
  } catch (error) {
    console.error('Get student timetable error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};