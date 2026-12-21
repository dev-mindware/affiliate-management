import {
  CallHandler,
  ConflictException,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, of, throwError } from "rxjs";
import { catchError, tap } from "rxjs/operators";

interface IdempotencyEntry {
  status: "PROCESSING" | "DONE";
  response?: unknown;
  expiresAt: number;
}

/**
 * Enforces idempotency when clients provide an `X-Idempotency-Key` header on financial mutations.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly store = new Map<string, IdempotencyEntry>();
  private readonly ttlMs = 15 * 60 * 1000;

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const rawKey = req.headers?.["x-idempotency-key"];
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;

    if (!key || typeof key !== "string" || !key.trim()) {
      return next.handle();
    }

    const now = Date.now();
    const scopedKey = `${req.method}:${req.path}:${key.trim()}`;
    const existing = this.store.get(scopedKey);

    if (existing && existing.expiresAt > now) {
      if (existing.status === "PROCESSING") {
        throw new ConflictException(
          "Transação com esta chave de idempotência já se encontra em processamento.",
        );
      }
      return of(existing.response);
    }

    this.store.set(scopedKey, { status: "PROCESSING", expiresAt: now + this.ttlMs });

    return next.handle().pipe(
      tap((response) => {
        this.store.set(scopedKey, {
          status: "DONE",
          response,
          expiresAt: Date.now() + this.ttlMs,
        });
      }),
      catchError((err) => {
        this.store.delete(scopedKey);
        return throwError(() => err);
      }),
    );
  }
}

