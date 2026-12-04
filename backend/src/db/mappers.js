// The API and services use camelCase; PostgreSQL columns use snake_case.
// Keep the conversion here so services never see SQL shapes.

// `address` is stored as TEXT but the API accepts an object (see user.schema.js).
function toAddressColumn(address) {
  if (address == null) return null;
  return typeof address === 'string' ? address : JSON.stringify(address);
}

function fromAddressColumn(address) {
  if (address == null) return null;
  try {
    return JSON.parse(address);
  } catch {
    return address;
  }
}

export function toUserRow(user) {
  return {
    id: user.id,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email.toLowerCase(),
    phone: user.phone ?? null,
    date_of_birth: user.dateOfBirth ?? null,
    address: toAddressColumn(user.address),
    role: user.role,
    password_hash: user.passwordHash ?? null,
    github_id: user.githubId ?? null,
  };
}

export function fromUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    dateOfBirth: row.date_of_birth
      ? (row.date_of_birth.toISOString?.().slice(0, 10) ?? String(row.date_of_birth).slice(0, 10))
      : null,
    address: fromAddressColumn(row.address),
    role: row.role,
    passwordHash: row.password_hash,
    githubId: row.github_id,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
