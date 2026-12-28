import { NotFoundException, ParseUUIDPipe } from '@nestjs/common';

/** Un id mal formé est traité comme "introuvable" plutôt que comme une erreur serveur. */
export const uuidPipe = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException({ code: 'NOT_FOUND' }),
});
