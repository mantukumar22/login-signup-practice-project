import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

export default function Dashboard() {
  const { user, setUser, logout } = useAuth();
  const [form, setForm] = useState({ name: "", bio: "" });

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || "", bio: user.bio || "" });
    }
  }, [user]);  

  const handleSave = async () => {
    try {
      const { data } = await api.put("/user/profile", form);
      setUser(data.user);
      alert("Profile updated");
    } catch (err) {
      alert(err.response?.data?.message || "Update failed");
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-950 via-gray-900 to-slate-950 text-white px-4 py-10">
      <div className="max-w-4xl mx-auto">

        <div className="bg-white/10 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-full bg-linear-to-r from-purple-500 to-blue-500 flex items-center justify-center text-3xl font-bold shadow-lg">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-3xl font-bold">Welcome, {user?.name}</h2>
                <p className="text-gray-400 mt-1">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="px-6 py-3 rounded-xl bg-red-500 hover:bg-red-600 transition font-medium shadow-lg shadow-red-500/30"
            >
              Log out
            </button>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="mb-8">
            <h3 className="text-2xl font-bold">Edit Profile</h3>
            <p className="text-gray-400 mt-2">Update your personal information</p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm text-gray-300 mb-2">Full Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter your name"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40 transition"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">Bio</label>
              <textarea
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Write something about yourself..."
                rows={5}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40 transition resize-none"
              />
            </div>

            <button
              onClick={handleSave}
              className="w-full md:w-auto px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 transition font-semibold shadow-lg shadow-blue-500/30"
            >
              Save Profile
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}