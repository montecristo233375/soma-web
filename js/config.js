/* Conexión con Supabase (base de datos + inicio de sesión + fotos).
   Vacío = MODO DEMOSTRACIÓN: el panel guarda en este navegador y la página lo lee de ahí.
   La clave es la PUBLICABLE (sb_publishable_…): puede estar en la página porque la seguridad
   la dan las políticas RLS. Nunca poner aquí la clave secreta ni la service_role.
   Proyecto: dufrciaqdzyfvpqedcyt (organización Fisiocucuta). */
window.SOMA_CONFIG = {
  supabaseUrl: "https://dufrciaqdzyfvpqedcyt.supabase.co",
  supabaseAnonKey: "sb_publishable_T3Eh_MWOooaKR_T8dkCsOg_MZMMMMmK"
};
