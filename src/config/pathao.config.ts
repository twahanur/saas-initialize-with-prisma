export const pathaoConfig = {
  baseURL: process.env.PATHAO_BASE_URL || 'https://courier-api-sandbox.pathao.com',
  clientId: process.env.PATHAO_CLIENT_ID || '',
  clientSecret: process.env.PATHAO_CLIENT_SECRET || '',
  username: process.env.PATHAO_USERNAME || '',
  password: process.env.PATHAO_PASSWORD || '',
  grantType: process.env.PATHAO_GRANT_TYPE || 'password',
};