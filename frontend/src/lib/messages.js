export function toRegisterChineseError(message = "") {
  const raw = String(message).toLowerCase();
  if (raw.includes("username already exists")) return "用户名已存在，请更换后重试";
  if (raw.includes("username>=3 and password>=6 required")) return "用户名至少 3 位，密码至少 6 位";
  if (raw.includes("invalid json")) return "请求格式错误，请重试";
  if (raw.includes("请求失败")) return "注册失败，请稍后重试";
  return "注册失败，请检查输入信息";
}

export function toSettingsChineseError(message = "") {
  const raw = String(message).toLowerCase();
  if (raw.includes("nickname is required")) return "昵称不能为空";
  if (raw.includes("nickname too long")) return "昵称过长，请控制在 32 个字符以内";
  if (raw.includes("current password is incorrect")) return "当前密码不正确";
  if (raw.includes("new password must be at least 6")) return "新密码至少 6 位";
  if (raw.includes("unsupported avatar format")) return "头像格式不支持，请使用常见图片格式";
  if (raw.includes("avatar size must be")) return "头像大小不能超过 4MB";
  return "设置保存失败，请稍后重试";
}
