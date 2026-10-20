// Configuración de modos de la aplicación.

// Muestra inicio de sesión y registro. La autenticación es simulada en el
// cliente: no realiza consultas a ninguna base de datos.
export const LOGIN_ACTIVO = true;

// Consumir datos desde la nube a través del BFF.
//   false -> la app opera con sus datos integrados.
//   true  -> lee y escribe idempotencia y eventos en el servicio.
export const USAR_AWS = false;
