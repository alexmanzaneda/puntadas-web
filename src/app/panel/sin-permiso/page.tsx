import { signOut } from '../actions';

// Ha entrado alguien con sesión pero que no está en la tabla admins
export default function NoAccessPage() {
  return (
    <main className="pt-10">
      <h1 className="panel-title">Esta cuenta no tiene permiso</h1>
      <p className="mt-4 text-body">
        Has entrado bien, pero tu correo todavía no puede subir piezas. Pide a Alex o a Sara que te den permiso.
      </p>
      <form action={signOut} className="mt-10">
        <button type="submit" className="panel-btn-outline w-full">
          Salir
        </button>
      </form>
    </main>
  );
}
