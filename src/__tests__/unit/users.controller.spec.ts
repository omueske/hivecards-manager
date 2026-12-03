import { UsersController } from '../../auth/users.controller';
import * as bcrypt from 'bcrypt';
import { BadRequestException } from '@nestjs/common';

describe('UsersController (unit)', () => {
  let controller: UsersController;
  let userModel: any;
  let authService: any;
  const userId = 'userid';
  const req: any = { user: { id: userId } };

  beforeEach(() => {
    userModel = {
      findById: jest.fn(),
      findByIdAndUpdate: jest.fn(),
    };
    authService = { signTokens: jest.fn().mockReturnValue({ accessToken: 'at', refreshToken: 'rt' }) };
    controller = new UsersController(userModel as any, authService);
  });

  describe('me', () => {
    it('returns minimal object when user missing', async () => {
      userModel.findById.mockReturnValue({ lean: () => ({ exec: jest.fn().mockResolvedValue(null) }) });
      const r = await controller.me(req);
      expect(r).toEqual({ id: userId, role: 'user' });
    });

    it('returns user data when found', async () => {
      const u = {
        _id: userId,
        email: 'a@b',
        username: 'u',
        streetHouseNumber: 'Musterweg 1',
        postalCode: '12345',
        city: 'Musterstadt',
        phone: '0123456789',
        operationNumber: 'DE-123-456',
        emailVerified: true,
        role: 'admin',
        breederCountry: 'DE',
        breederAssociation: 12,
        breederNumber: 345,
        defaultApiaryNumber: 7,
        defaultMatingType: 2,
        isObmann: true,
        obmannNumber: 88,
        dateInputMode: 'full',
      };
      userModel.findById.mockReturnValue({ lean: () => ({ exec: jest.fn().mockResolvedValue(u) }) });
      const r = await controller.me(req);
      expect(r).toEqual({
        id: userId,
        email: 'a@b',
        username: 'u',
        streetHouseNumber: 'Musterweg 1',
        postalCode: '12345',
        city: 'Musterstadt',
        phone: '0123456789',
        operationNumber: 'DE-123-456',
        emailVerified: true,
        role: 'admin',
        breederCountry: 'DE',
        breederAssociation: 12,
        breederAssociationCode: 'DE-12',
        breederNumber: 345,
        defaultApiaryNumber: 7,
        defaultMatingType: 2,
        isObmann: true,
        obmannNumber: 88,
        dateInputMode: 'full',
      });
    });
  });

  describe('updateMe', () => {
    const mockUpdated = (doc: any) =>
      userModel.findByIdAndUpdate.mockReturnValue({ lean: () => ({ exec: jest.fn().mockResolvedValue(doc) }) });

    it('updates username and ignores email changes', async () => {
      const updated = {
        _id: userId,
        email: 'old@e',
        username: 'new',
        emailVerified: true,
        role: 'user',
        isObmann: false,
      };
      mockUpdated(updated);
      const r = await controller.updateMe(req, { username: 'new', email: 'new@e' });
      expect(r).toEqual({
        id: userId,
        email: 'old@e',
        username: 'new',
        streetHouseNumber: undefined,
        postalCode: undefined,
        city: undefined,
        phone: undefined,
        operationNumber: undefined,
        emailVerified: true,
        role: 'user',
        breederCountry: undefined,
        breederAssociation: undefined,
        breederAssociationCode: undefined,
        breederNumber: undefined,
        defaultApiaryNumber: undefined,
        defaultMatingType: undefined,
        isObmann: false,
        obmannNumber: undefined,
        dateInputMode: undefined,
      });
      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith(userId, { username: 'new' }, { returnDocument: 'after' });
    });

    it('updates breeder profile defaults', async () => {
      const updated = {
        _id: userId,
        email: 'e@e',
        username: 'u',
        emailVerified: true,
        role: 'user',
        breederCountry: 'DE',
        breederAssociation: 1,
        breederNumber: 2,
        defaultApiaryNumber: 3,
        defaultMatingType: 1,
        isObmann: true,
        obmannNumber: 4,
        dateInputMode: 'week',
      };
      mockUpdated(updated);

      await controller.updateMe(req, {
        breederCountry: 'de',
        breederAssociation: 1,
        breederNumber: 2,
        defaultApiaryNumber: 3,
        defaultMatingType: 1,
        isObmann: true,
        obmannNumber: 4,
        dateInputMode: 'week',
      });

      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith(
        userId,
        expect.objectContaining({
          breederCountry: 'DE',
          breederAssociation: 1,
          breederNumber: 2,
          defaultApiaryNumber: 3,
          defaultMatingType: 1,
          isObmann: true,
          obmannNumber: 4,
          dateInputMode: 'week',
        }),
        { returnDocument: 'after' },
      );
    });

    it('updates breeder country and association by breederAssociationCode', async () => {
      const updated = {
        _id: userId,
        email: 'e@e',
        username: 'u',
        emailVerified: true,
        role: 'user',
        breederCountry: 'DE',
        breederAssociation: 12,
      };
      mockUpdated(updated);

      await controller.updateMe(req, {
        breederAssociationCode: 'de-12',
      });

      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith(
        userId,
        expect.objectContaining({
          breederCountry: 'DE',
          breederAssociation: 12,
        }),
        { returnDocument: 'after' },
      );
    });

    it('rejects password change without current password', async () => {
      await expect(controller.updateMe(req, { password: 'newpassword' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects too short new password', async () => {
      await expect(
        controller.updateMe(req, { password: 'short', currentPassword: 'oldpassword' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects wrong current password', async () => {
      const hash = await bcrypt.hash('oldpassword', 1);
      userModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue({ passwordHash: hash }) });
      await expect(
        controller.updateMe(req, { password: 'newpassword', currentPassword: 'wrong' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('hashes password, bumps tokenVersion and renews refresh cookie', async () => {
      const hash = await bcrypt.hash('oldpassword', 1);
      userModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue({ passwordHash: hash }) });
      const updated = { _id: userId, email: 'e@e', username: 'u', emailVerified: true, role: 'user', tokenVersion: 3 };
      mockUpdated(updated);
      const spyHash = jest.spyOn(bcrypt, 'hash' as any).mockResolvedValue('hashed' as any);
      const res: any = { cookie: jest.fn() };
      await controller.updateMe(req, { password: 'newpassword', currentPassword: 'oldpassword' }, res);
      expect(spyHash).toHaveBeenCalled();
      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith(
        userId,
        { passwordHash: 'hashed', $inc: { tokenVersion: 1 } },
        { returnDocument: 'after' },
      );
      expect(authService.signTokens).toHaveBeenCalledWith(userId, 'user', 3);
      expect(res.cookie).toHaveBeenCalledWith('hc_refresh', 'rt', expect.any(Object));
      spyHash.mockRestore();
    });

    it('throws if user not found after update', async () => {
      mockUpdated(null);
      await expect(controller.updateMe(req, { username: 'x' } as any)).rejects.toThrow();
    });

    it('rejects invalid breeder profile values', async () => {
      await expect(controller.updateMe(req, { breederAssociation: 0 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
      await expect(controller.updateMe(req, { breederAssociationCode: 'ZZ-1' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
      await expect(controller.updateMe(req, { obmannNumber: 1, isObmann: false })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('returns breeder association options', async () => {
      const result = await controller.breederAssociations();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toEqual(
        expect.objectContaining({
          code: expect.any(String),
          country: expect.any(String),
          associationNumber: expect.any(Number),
          name: expect.any(String),
        }),
      );
    });

    it('updates role for target user', async () => {
      const updated = { _id: 'target1', email: 'x@x', username: 'x', role: 'admin' };
      userModel.findByIdAndUpdate.mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue(updated) }),
      });
      const result = await controller.updateRole(req, 'target1', { role: 'admin' });
      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith(
        'target1',
        { role: 'admin', $inc: { tokenVersion: 1 } },
        { returnDocument: 'after' },
      );
      expect(result).toEqual({ id: 'target1', email: 'x@x', username: 'x', role: 'admin' });
    });

    it('rejects invalid role values', async () => {
      await expect(controller.updateRole(req, 'target1', { role: 'owner' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects when role target not found', async () => {
      userModel.findByIdAndUpdate.mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue(null) }),
      });
      await expect(controller.updateRole(req, 'missing', { role: 'admin' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});