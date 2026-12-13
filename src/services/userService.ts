import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { NotFoundError, ConflictError, UnauthorizedError } from '../utils/errors';
import bcrypt from 'bcrypt';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserService');
const userRepository = AppDataSource.getRepository(User);

interface FindAllOptions {
    page: number;
    limit: number;
    sort: string;
    order: 'ASC' | 'DESC';
}

export class UserService {
    static async findAll(options: FindAllOptions): Promise<[User[], number]> {
        const { page, limit, sort, order } = options;
        const skip = (page - 1) * limit;
        
        return userRepository.findAndCount({
            select: { id: true, name: true, email: true, isActive: true, isVerified: true, role: true, age: true, gender: true, createdAt: true, updatedAt: true },
            order: { [sort]: order },
            skip,
            take: limit,
        });
    }

    static async findById(id: number): Promise<User> {
        const user = await userRepository.findOne({
            where: { id },
            select: { id: true, name: true, email: true, isActive: true, isVerified: true, role: true, age: true, gender: true, createdAt: true, updatedAt: true },
        });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }
        
        return user;
    }

    static async create(data: { 
        name: string; 
        email: string; 
        password: string; 
        age?: number;
        gender?: User['gender'];
        role?: User['role'];
    }): Promise<User> {
        const existing = await userRepository.findOne({ 
            where: { email: data.email } 
        });
        
        if (existing) {
            throw new ConflictError('A user with this email already exists');
        }
        
        const hashedPassword = await bcrypt.hash(data.password, 10);
        
        const user = userRepository.create({
            ...data,
            role: data.role || 'user',
            password: hashedPassword,
            // Accounts created through the admin-only user endpoint are trusted
            // and do not need to complete email verification.
            isVerified: true,
            verificationToken: null,
            verificationTokenExpiry: null,
        });
        
        const savedUser = await userRepository.save(user);
        delete (savedUser as any).password;
        
        return savedUser;
    }

    static async changeOwnPassword(id: number, currentPassword: string, newPassword: string): Promise<void> {
        const user = await userRepository.createQueryBuilder('user')
            .addSelect('user.password')
            .where('user.id = :id', { id })
            .getOne();
        if (!user) throw new NotFoundError('User', id);
        const valid = await bcrypt.compare(currentPassword, user.password);
        if (!valid) throw new UnauthorizedError('Your current password is incorrect.');
        user.password = await bcrypt.hash(newPassword, 10);
        await userRepository.save(user);
    }

    static async updateProfile(id: number, data: { name?: string; age?: number | null; gender?: User['gender'] }): Promise<User> {
        const user = await userRepository.findOne({ where: { id } });
        if (!user) throw new NotFoundError('User', id);
        if (data.name !== undefined) user.name = data.name;
        if (data.age !== undefined) user.age = data.age;
        if (data.gender !== undefined) user.gender = data.gender;
        const saved = await userRepository.save(user);
        const { password, ...safeUser } = saved as any;
        return safeUser;
    }

    static async update(id: number, data: Partial<User>): Promise<User> {
        const user = await userRepository.findOne({ where: { id } });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }
        
        if (data.email && data.email !== user.email) {
            const existing = await userRepository.findOne({ 
                where: { email: data.email } 
            });
            
            if (existing) {
                throw new ConflictError('A user with this email already exists');
            }
        }
        
        const { password, ...profileUpdates } = data as Partial<User> & { password?: string };
        Object.assign(user, profileUpdates);
        if (password) user.password = await bcrypt.hash(password, 10);
        const saved = await userRepository.save(user);
        const { password: _password, verificationToken: _verificationToken, resetPasswordToken: _resetPasswordToken, ...safeUser } = saved as any;
        return safeUser as User;
    }

    static async delete(id: number): Promise<void> {
        const user = await userRepository.findOne({ where: { id } });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }
        
        await userRepository.remove(user);
    }
}
