import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import App from "./App";
import { api } from "./lib/api";

vi.mock("./lib/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("./lib/api")>(),
  api: {
    providers: vi.fn(),
    me: vi.fn(),
    loginWithApiToken: vi.fn(),
    listTorrents: vi.fn(),
  },
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function mockLogin(apiTokenEnabled?: boolean) {
  vi.mocked(api.providers).mockResolvedValue({
    authEnabled: true,
    oidcEnabled: false,
    localEnabled: false,
    apiTokenEnabled,
  });
  vi.mocked(api.me).mockResolvedValue({
    authenticated: false,
    username: "",
    role: "anonymous",
    authMethod: "none",
  });
}

it("supports login when API Token is the only enabled method", async () => {
  mockLogin(true);
  const session = {
    authenticated: true,
    username: "api-token",
    role: "admin",
    authMethod: "api_token",
  };
  vi.mocked(api.loginWithApiToken).mockImplementation(async () => {
    vi.mocked(api.me).mockResolvedValue(session);
    return session;
  });
  vi.mocked(api.listTorrents).mockResolvedValue({ items: [], totalCount: 0, hasNextPage: false });
  const user = userEvent.setup();
  render(<App />);
  await user.type(await screen.findByLabelText("API Token"), "test-token");
  await user.click(screen.getByRole("button", { name: "使用 API Token 登录" }));
  expect(api.loginWithApiToken).toHaveBeenCalledWith("test-token");
  expect(await screen.findByText("api-token · admin")).toBeInTheDocument();
});

it("shows token validation errors on the login page", async () => {
  mockLogin(true);
  vi.mocked(api.loginWithApiToken).mockRejectedValue(new Error("API Token 无效"));
  const user = userEvent.setup();
  render(<App />);
  await user.type(await screen.findByLabelText("API Token"), "invalid");
  await user.click(screen.getByRole("button", { name: "使用 API Token 登录" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("API Token 无效");
});

it("hides token login for cores without apiTokenEnabled", async () => {
  mockLogin();
  render(<App />);
  await screen.findByText("后端要求认证，但没有可用的登录方式。");
  expect(screen.queryByLabelText("API Token")).not.toBeInTheDocument();
});
