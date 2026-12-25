/** Deep-copies plain JSON data such as theme definitions. */
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
