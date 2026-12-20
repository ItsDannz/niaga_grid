import { ArgumentsHost, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const request = { method: 'POST', url: '/api/auth/login' };

  function host(): ArgumentsHost {
    return {
      switchToHttp: () => ({ getResponse: () => ({ status }), getRequest: () => request }),
    } as unknown as ArgumentsHost;
  }

  beforeEach(() => {
    json.mockClear();
    status.mockClear();
    filter = new AllExceptionsFilter();
  });

  it('memetakan HttpException 400 ke struktur error seragam', () => {
    filter.catch(new BadRequestException('Payload tidak valid'), host());
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      message: 'Payload tidak valid',
      error: 'Bad Request',
      path: '/api/auth/login',
      timestamp: expect.any(String),
    });
  });

  it('mempertahankan message berbentuk array (ValidationPipe)', () => {
    filter.catch(new BadRequestException(['name minimal 2 karakter']), host());
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, message: ['name minimal 2 karakter'] }),
    );
  });

  it('memetakan Prisma P2002 ke 409 Conflict', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError('unique constraint', {
      code: 'P2002',
      clientVersion: '7.10.1',
    });
    filter.catch(prismaError, host());
    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        message: 'Data dengan nilai unik tersebut sudah terdaftar',
        error: 'Conflict',
      }),
    );
  });

  it('memetakan Prisma P2025 ke 404 Not Found', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError('not found', {
      code: 'P2025',
      clientVersion: '7.10.1',
    });
    filter.catch(prismaError, host());
    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, message: 'Data tidak ditemukan', error: 'Not Found' }),
    );
  });

  it('memetakan error tak dikenal ke 500 dengan pesan generik', () => {
    filter.catch(new Error('boom'), host());
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        message: 'Terjadi kesalahan pada server',
        error: 'Internal Server Error',
        path: '/api/auth/login',
        timestamp: expect.any(String),
      }),
    );
    const body = json.mock.calls[0][0] as Record<string, unknown>;
    expect(JSON.stringify(body)).not.toContain('boom');
  });

  it('memetakan HttpException 404 dengan pesan kustom', () => {
    filter.catch(new NotFoundException('Data tidak ditemukan'), host());
    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404, error: 'Not Found' }));
  });
});
