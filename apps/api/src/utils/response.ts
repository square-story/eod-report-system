export const successResponse = <T>(data: T, message = 'Success') =>
  ({ success: true, message, data } as const);

export const errorResponse = (message: string) =>
  ({ success: false, message, data: null } as const);
