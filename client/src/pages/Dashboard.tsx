import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, logout } = useAuth();
  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Hi, {user?.name}</h1>
        <button onClick={logout} className="text-sm text-red-600">Log out</button>
      </div>
      <p className="mt-4 text-gray-500">Groups will show up here.</p>
    </div>
  );
}