export async function camelToSnakeCase(obj: any) {
  if (Array.isArray(obj)) {
    return await Promise.all(
      obj.map(async (item) => {
        if (typeof item === 'object' && item !== null) {
          return await camelToSnakeCaseObject(item);
        }

        return item;
      }),
    );
  } else if (typeof obj === 'object' && obj !== null) {
    return await camelToSnakeCaseObject(obj);
  }
  return obj;
}

async function camelToSnakeCaseObject(obj: any) {
  const newObject: any = {};
  const excludes = ['passwordHash', 'otp', 'otpExpiry', 'salt', 'Id'];
  for (const key in obj) {
    if (obj.hasOwnProperty(key) && !excludes.includes(key)) {
      const value = obj[key];
      const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();

      if (value instanceof Date || (typeof value === 'string' && !isNaN(Date.parse(value)))) {
        newObject[snakeKey] = value;
      } else {
        newObject[snakeKey] = await camelToSnakeCase(value);
      }
    }
  }
  return newObject;
}
