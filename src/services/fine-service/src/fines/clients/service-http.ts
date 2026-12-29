import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

export interface ServiceRequestOptions {
  method?: string;
  authorization?: string;
  body?: unknown;
}

export async function serviceRequest<T>(
  url: string,
  options: ServiceRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
  };
  if (options.authorization) {
    headers.authorization = options.authorization;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    throw new BadGatewayException(
      `Upstream service unavailable: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!response.ok) {
    let message = `Upstream service returned ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) {
        message = body.message.join('; ');
      } else if (typeof body.message === 'string') {
        message = body.message;
      }
    } catch {
      // Keep generic upstream status message.
    }

    if (response.status === 400) throw new BadRequestException(message);
    if (response.status === 401) throw new UnauthorizedException(message);
    if (response.status === 403) throw new ForbiddenException(message);
    if (response.status === 404) throw new NotFoundException(message);
    if (response.status === 409) throw new ConflictException(message);
    throw new BadGatewayException(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
