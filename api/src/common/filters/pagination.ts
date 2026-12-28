import { BadRequestException } from "@nestjs/common";
import { BaseFilterDto } from "../dto/filter.dto";
import { luandaDayEnd, parseLuandaDay } from "../luanda-time";

export function normalizePagination(filter: BaseFilterDto) {
  const page = Math.max(1, Number(filter.page || 1));
  const limit = Math.min(100, Math.max(1, Number(filter.limit || 10)));
  return { page, limit, skip: (page - 1) * limit };
}

export function dateRange(filter: BaseFilterDto) {
  const createdAt: Record<string, Date> = {};
  if (filter.createdFrom) createdAt.gte = parseLuandaDay(filter.createdFrom) ?? new Date(filter.createdFrom);
  if (filter.createdTo) {
    // Uma data sem hora inclui o dia inteiro; caso contrário o último dia ficava de fora.
    const day = parseLuandaDay(filter.createdTo);
    createdAt.lte = day ? luandaDayEnd(day) : new Date(filter.createdTo);
  }
  return Object.keys(createdAt).length ? { createdAt } : {};
}

export function orderBy(filter: BaseFilterDto, allowed: Record<string, string>, fallback: string) {
  const key = filter.orderBy || fallback;
  const field = allowed[key];
  if (!field) throw new BadRequestException(`Campo orderBy invÃ¡lido: ${key}`);
  return { [field]: String(filter.orderDirection || "desc").toLowerCase() === "asc" ? "asc" : "desc" };
}

export function paginated<T>(items: T[], total: number, page: number, limit: number) {
  return { items, total, page, limit, pages: Math.ceil(total / limit) };
}
