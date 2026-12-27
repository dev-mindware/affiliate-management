import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { resolveAdminPassword, resolveJwtSecret } from "../common/security/credentials";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./strategies/jwt.strategy";

const jwt = new JwtService({ secret: "test-secret", signOptions: { expiresIn: "15m" } });

function setup(password = "palavra-antiga") {
  const user: any = {
    id: "u1",
    email: "ana@example.com",
    role: UserRole.AFFILIATE,
    isActive: true,
    tokenVersion: 0,
    passwordHash: bcrypt.hashSync(password, 4),
    affiliate: { nomeCompleto: "Ana", status: "ACTIVE" },
  };
  const apply = (data: any) => {
    const { tokenVersion, ...rest } = data;
    Object.assign(user, rest);
    if (tokenVersion?.increment) user.tokenVersion += tokenVersion.increment;
    return { ...user };
  };
  const prisma: any = {
    user: {
      findUnique: jest.fn(async () => ({ ...user })),
      update: jest.fn(async ({ data }: any) => apply(data)),
      updateMany: jest.fn(async ({ where, data }: any) => {
        if (where.tokenVersion !== user.tokenVersion) return { count: 0 };
        apply(data);
        return { count: 1 };
      }),
    },
    affiliate: { findFirst: jest.fn().mockResolvedValue(null) },
  };
  const mail: any = { sendPasswordReset: jest.fn(), sendPasswordSetup: jest.fn() };
  const service = new AuthService(prisma, jwt, mail);
  const strategy = new JwtStrategy({ get: () => "test-secret" } as any, prisma);
  const validate = (token: string) => strategy.validate(jwt.verify(token));
  return { user, prisma, mail, service, validate };
}

const tokenFrom = (url: string) => decodeURIComponent(url.split("token=")[1]);

describe("tokens de acesso", () => {
  it("só aceita tokens do tipo access", async () => {
    const { service, validate, mail } = setup();
    const tokens = await service.login("ana@example.com", "palavra-antiga");
    await service.forgotPassword("ana@example.com");

    await expect(validate(tokens.access_token)).resolves.toMatchObject({ id: "u1" });
    await expect(validate(tokens.refresh_token)).rejects.toThrow(UnauthorizedException);
    await expect(validate(tokenFrom(mail.sendPasswordReset.mock.calls[0][1]))).rejects.toThrow(UnauthorizedException);
  });

  it("mantém as sessões emitidas antes de existir versão", async () => {
    const { validate } = setup();
    await expect(validate(jwt.sign({ sub: "u1", type: "access" }))).resolves.toMatchObject({ id: "u1" });
  });
});

describe("mudança de palavra-passe", () => {
  it("exige a palavra-passe actual", async () => {
    const { service, prisma } = setup();
    await expect(service.changePassword("u1", "errada", "palavra-nova")).rejects.toThrow(BadRequestException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("termina as outras sessões e devolve tokens válidos", async () => {
    const { service, validate } = setup();
    const old = await service.login("ana@example.com", "palavra-antiga");
    const fresh = await service.changePassword("u1", "palavra-antiga", "palavra-nova");

    await expect(validate(old.access_token)).rejects.toThrow(UnauthorizedException);
    await expect(service.refresh(old.refresh_token)).rejects.toThrow(UnauthorizedException);
    await expect(validate(fresh.access_token)).resolves.toMatchObject({ id: "u1" });
    await expect(service.refresh(fresh.refresh_token)).resolves.toHaveProperty("access_token");
  });

  it("o link de recuperação só funciona uma vez", async () => {
    const { service, mail } = setup();
    await service.forgotPassword("ana@example.com");
    const token = tokenFrom(mail.sendPasswordReset.mock.calls[0][1]);

    const results = await Promise.allSettled([
      service.resetPassword(token, "palavra-nova"),
      service.resetPassword(token, "palavra-outra"),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await expect(service.resetPassword(token, "mais-uma")).rejects.toThrow(BadRequestException);
  });

  it("recusa a antiga palavra-passe por omissão", async () => {
    const { service } = setup("Mindware123");
    await expect(service.login("ana@example.com", "Mindware123")).rejects.toThrow(/nova palavra-passe/);
    await expect(service.changePassword("u1", "Mindware123", "Mindware123")).rejects.toThrow(BadRequestException);
  });
});

describe("credenciais em produção", () => {
  const env = { ...process.env };
  beforeEach(() => {
    process.env.NODE_ENV = "production";
    delete process.env.FIRST_ADMIN_PASSWORD;
  });
  afterEach(() => {
    process.env = { ...env };
  });

  it("não arranca sem SECRET_KEY própria", () => {
    expect(() => resolveJwtSecret("")).toThrow();
    expect(() => resolveJwtSecret("change-me")).toThrow();
    expect(resolveJwtSecret("um-valor-proprio")).toBe("um-valor-proprio");
  });

  it("ignora a palavra-passe de administrador de exemplo", () => {
    expect(resolveAdminPassword(undefined)).toBeNull();
    expect(resolveAdminPassword("admin-password")).toBeNull();
    expect(resolveAdminPassword("propria")).toBe("propria");
  });

  it("desactiva um administrador que ainda usa o valor de exemplo", async () => {
    const { service, user } = setup("admin-password");
    await service.initAdminFromEnv();
    expect(bcrypt.compareSync("admin-password", user.passwordHash)).toBe(false);
    expect(user.tokenVersion).toBe(1);
  });

  it("não toca num administrador com palavra-passe própria", async () => {
    const { service, prisma } = setup("propria");
    await service.initAdminFromEnv();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("reiniciar com a mesma palavra-passe não termina as sessões", async () => {
    const { service, user } = setup("propria");
    user.role = UserRole.ADMIN;
    process.env.FIRST_ADMIN_PASSWORD = "propria";
    await service.initAdminFromEnv();
    expect(user.tokenVersion).toBe(0);
  });
});
