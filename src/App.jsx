import React, { useState, useEffect } from 'react';
import { Heart, MapPin, Calendar, Users, PawPrint, Filter, LogOut } from 'lucide-react';

const PetAdoptionSystem = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loginForm, setLoginForm] = useState({
    username: '',
    password: '',
    userType: 'adopter'
  });
  const [loginError, setLoginError] = useState('');

  // Dashboard states
  const [activeTab, setActiveTab] = useState('pets');
  const [pets, setPets] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [adopters, setAdopters] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [adoptions, setAdoptions] = useState([]);
  const [staff, setStaff] = useState([]);
  const [stats, setStats] = useState({ total: 0, available: 0, adopted: 0, pending: 0 });
  const [loading, setLoading] = useState(false);
  const [filterSpecies, setFilterSpecies] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterShelter, setFilterShelter] = useState('All');
  const [showAdoptionForm, setShowAdoptionForm] = useState(false);
  const [selectedPet, setSelectedPet] = useState(null);
  const [adoptionFormData, setAdoptionFormData] = useState({
    name: '',
    contact: '',
    address: '',
    idType: 'Aadhar',
    idNumber: ''
  });

  const API_URL = 'http://localhost:3000/api';

  // Check for saved login on component mount
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    const savedUserType = localStorage.getItem('userType');
    
    if (savedUser && savedUserType) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setCurrentUser(parsedUser);
        setLoginForm(prev => ({ ...prev, userType: savedUserType }));
        setIsLoggedIn(true);
        // Fetch data after state is set
        setTimeout(() => fetchData(), 100);
      } catch (error) {
        console.error('Error loading saved session:', error);
        localStorage.removeItem('currentUser');
        localStorage.removeItem('userType');
      }
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });

      const data = await response.json();

      if (data.success) {
        setCurrentUser(data.user);
        setIsLoggedIn(true);
        
        // Save to localStorage for persistence
        localStorage.setItem('currentUser', JSON.stringify(data.user));
        localStorage.setItem('userType', loginForm.userType);
        
        fetchData();
      } else {
        setLoginError(data.message || 'Invalid credentials');
      }
    } catch (error) {
      setLoginError('Login failed. Please try again.');
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    setLoginForm({ username: '', password: '', userType: 'adopter' });
    
    // Clear localStorage
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userType');
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [petsRes, sheltersRes, statsRes, breedsRes, adoptionsRes, adoptersRes, staffRes] = await Promise.all([
        fetch(`${API_URL}/pets`),
        fetch(`${API_URL}/shelters`),
        fetch(`${API_URL}/stats`),
        fetch(`${API_URL}/breeds`),
        fetch(`${API_URL}/adoptions`),
        fetch(`${API_URL}/adopters`),
        fetch(`${API_URL}/staff`)
      ]);

      setPets(await petsRes.json());
      setShelters(await sheltersRes.json());
      setStats(await statsRes.json());
      setBreeds(await breedsRes.json());
      setAdoptions(await adoptionsRes.json());
      setAdopters(await adoptersRes.json());
      setStaff(await staffRes.json());
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoading(false);
    }
  };

 const handleAdopt = async (petId) => {
  const pet = pets.find(p => p.pet_id === petId);
  setSelectedPet(pet);
  setShowAdoptionForm(true);
};

const submitAdoptionForm = async (e) => {
  e.preventDefault();
  try {
    const response = await fetch(`${API_URL}/adopt-pet`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pet_id: selectedPet.pet_id,
        adopter_name: adoptionFormData.name,
        contact: adoptionFormData.contact,
        address: adoptionFormData.address,
        identification: adoptionFormData.idType,
        identification_no: adoptionFormData.idNumber,
        staff_id: currentUser?.staff_id || null
      })
    });

    const data = await response.json();

    if (response.ok) {
      alert('🎉 Adoption successful! Thank you for giving a pet a home!');
      setShowAdoptionForm(false);
      setAdoptionFormData({
        name: '',
        contact: '',
        address: '',
        idType: 'Aadhar',
        idNumber: ''
      });
      fetchData();
    } else {
      alert(data.message || 'Failed to process adoption');
    }
  } catch (error) {
    console.error('Error submitting adoption:', error);
    alert('Failed to submit adoption form');
  }
};

  const filteredPets = pets.filter(pet => {
    // For adopters, only show Available pets
    if (loginForm.userType === 'adopter' && pet.adoption_status !== 'Available') {
      return false;
    }
    
    if (filterSpecies !== 'All' && pet.species !== filterSpecies) return false;
    if (filterStatus !== 'All' && pet.adoption_status !== filterStatus) return false;
    if (filterShelter !== 'All' && pet.shelter_id !== parseInt(filterShelter)) return false;
    return true;
  });

  const getStatusColor = (status) => {
    switch(status) {
      case 'Available': return 'bg-green-100 text-green-800';
      case 'Adopted': return 'bg-blue-100 text-blue-800';
      case 'Pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPetEmoji = (species) => species === 'Dog' ? '🐕' : '🐱';

  // Login Page
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <Heart className="text-pink-500 mx-auto mb-4" size={64} />
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
              Pet Adoption System
            </h1>
            <p className="text-gray-600">Login to continue</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Login As</label>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setLoginForm({...loginForm, userType: 'adopter'})}
                  className={`flex-1 py-3 rounded-lg font-medium transition-colors ${
                    loginForm.userType === 'adopter' 
                      ? 'bg-purple-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  👥 Adopter
                </button>
                <button
                  type="button"
                  onClick={() => setLoginForm({...loginForm, userType: 'staff'})}
                  className={`flex-1 py-3 rounded-lg font-medium transition-colors ${
                    loginForm.userType === 'staff' 
                      ? 'bg-purple-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  👔 Staff
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Username (Name)</label>
              <input
                type="text"
                value={loginForm.username}
                onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                placeholder="Enter your name"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password (Contact Number)</label>
              <input
                type="text"
                value={loginForm.password}
                onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                placeholder="Enter your contact number"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
            </div>

            {loginError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg text-sm text-gray-600">
            <p className="font-semibold mb-2">Demo Credentials:</p>
            <p><strong>Adopter:</strong> Name: Amit Verma, Password: 9811122233</p>
            <p><strong>Staff:</strong> Name: Ravi Kumar, Password: 9876000001</p>
          </div>
        </div>
      </div>
    );
  }

  // Loading State
  if (loading && pets.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <PawPrint className="text-purple-600 animate-bounce mx-auto mb-4" size={64} />
          <p className="text-xl text-gray-600">Loading data...</p>
        </div>
      </div>
    );
  }

  // Dashboard
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      {/* Navbar */}
      <nav className="bg-white shadow-lg sticky top-0 z-50">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Heart className="text-pink-500" size={32} />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Pet Adoption System
                </h1>
                <p className="text-sm text-gray-600">
                  Welcome, {currentUser?.name} ({currentUser?.role || loginForm.userType})
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={fetchData}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
              >
                🔄 Refresh
              </button>
              <button 
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm flex items-center gap-2"
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('pets')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'pets' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🐾 Pets
            </button>
            <button
              onClick={() => setActiveTab('shelters')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'shelters' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🏠 Shelters
            </button>
            <button
              onClick={() => setActiveTab('breeds')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'breeds' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🐕 Breeds
            </button>
            {loginForm.userType === 'staff' && (
              <>
                <button
                  onClick={() => setActiveTab('adopters')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === 'adopters' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  👥 Adopters
                </button>
                <button
                  onClick={() => setActiveTab('adoptions')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === 'adoptions' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  📋 Adoptions
                </button>
                <button
                  onClick={() => setActiveTab('staff')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === 'staff' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  👔 Staff
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <div className="px-4 py-4">
        {/* Pets Tab */}
        {activeTab === 'pets' && (
          <div>
            {/* Stats Cards - Only show for staff */}
            {loginForm.userType === 'staff' && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-purple-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Total Pets</p>
                    <p className="text-3xl font-bold text-purple-600">{stats.total}</p>
                  </div>
                  <PawPrint className="text-purple-500" size={32} />
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-green-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Available</p>
                    <p className="text-3xl font-bold text-green-600">{stats.available}</p>
                  </div>
                  <Heart className="text-green-500" size={32} />
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-blue-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Adopted</p>
                    <p className="text-3xl font-bold text-blue-600">{stats.adopted}</p>
                  </div>
                  <Users className="text-blue-500" size={32} />
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-yellow-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Pending</p>
                    <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
                  </div>
                  <Calendar className="text-yellow-500" size={32} />
                </div>
              </div>
            </div>
            )}

            {/* Filters */}
            <div className="bg-white rounded-xl p-6 shadow-lg mb-8">
              <div className="flex items-center gap-2 mb-4">
                <Filter size={20} className="text-purple-600" />
                <h2 className="text-lg font-semibold text-gray-800">Filters</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Species</label>
                  <select 
                    value={filterSpecies}
                    onChange={(e) => setFilterSpecies(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="All">All Species</option>
                    <option value="Dog">Dogs</option>
                    <option value="Cat">Cats</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select 
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="All">All Status</option>
                    <option value="Available">Available</option>
                    <option value="Adopted">Adopted</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Shelter</label>
                  <select 
                    value={filterShelter}
                    onChange={(e) => setFilterShelter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="All">All Shelters</option>
                    {shelters.map(s => (
                      <option key={s.shelter_id} value={s.shelter_id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Pets Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPets.map(pet => (
                <div key={pet.pet_id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                  <div className="bg-gradient-to-br from-purple-400 to-pink-400 h-48 flex items-center justify-center text-8xl">
                    {getPetEmoji(pet.species)}
                  </div>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">{pet.breed_name}</h3>
                        <p className="text-gray-600 text-sm">{pet.species} • {pet.gender}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(pet.adoption_status)}`}>
                        {pet.adoption_status}
                      </span>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} />
                        <span>Age: {pet.age} years</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Heart size={16} />
                        <span>Health: {pet.health_status}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin size={16} />
                        <span>{pet.shelter_name} - {pet.shelter_location}</span>
                      </div>
                    </div>
                    {pet.adoption_status === 'Available' && (
                      <button 
                        onClick={() => handleAdopt(pet.pet_id)}
                        className="w-full mt-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-2 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-colors"
                      >
                        Adopt Me!
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shelters Tab */}
        {activeTab === 'shelters' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Our Shelters</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {shelters.map(shelter => (
                <div key={shelter.shelter_id} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <h3 className="text-xl font-bold text-gray-800 mb-4">{shelter.name}</h3>
                  <div className="space-y-2 text-gray-600">
                    <div className="flex items-center gap-2">
                      <MapPin size={18} className="text-purple-600" />
                      <span>{shelter.location}</span>
                    </div>
                    <p><strong>Address:</strong> {shelter.address}</p>
                    <p><strong>Contact:</strong> {shelter.contact}</p>
                    <p><strong>Registration:</strong> {shelter.registration_no}</p>
                    <p><strong>Capacity:</strong> {shelter.capacity} pets</p>
                    <p className="text-purple-600 font-semibold">
                      Current: {pets.filter(p => p.shelter_id === shelter.shelter_id).length} pets
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Adopters Tab */}
        {activeTab === 'adopters' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Registered Adopters</h2>
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-600 text-white">
                    <tr>
                      <th className="px-6 py-3 text-left">ID</th>
                      <th className="px-6 py-3 text-left">Name</th>
                      <th className="px-6 py-3 text-left">Contact</th>
                      <th className="px-6 py-3 text-left">Address</th>
                      <th className="px-6 py-3 text-left">ID Type</th>
                      <th className="px-6 py-3 text-left">ID Number</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {adopters.map(adopter => (
                      <tr key={adopter.adopter_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">{adopter.adopter_id}</td>
                        <td className="px-6 py-4 font-medium">{adopter.name}</td>
                        <td className="px-6 py-4">{adopter.contact}</td>
                        <td className="px-6 py-4">{adopter.address}</td>
                        <td className="px-6 py-4">{adopter.identification}</td>
                        <td className="px-6 py-4">{adopter.identification_no}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Breeds Tab */}
        {activeTab === 'breeds' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Breed Catalog</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {breeds.map(breed => (
                <div key={breed.breed_id} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <div className="text-center mb-4">
                    <div className="text-6xl mb-2">{breed.species === 'Dog' ? '🐕' : '🐱'}</div>
                    <h3 className="text-xl font-bold text-gray-800">{breed.name}</h3>
                    <p className="text-gray-600">{breed.species}</p>
                  </div>
                  <div className="space-y-2 text-gray-600 text-sm">
                    <p><strong>Average Lifespan:</strong> {breed.avg_lifespan} years</p>
                    <p><strong>Origin:</strong> {breed.origin}</p>
                    <p className="text-purple-600 font-semibold">
                      {pets.filter(p => p.breed_name === breed.name).length} pets of this breed
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Adoptions Tab */}
        {activeTab === 'adoptions' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Adoption Records</h2>
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-600 text-white">
                    <tr>
                      <th className="px-6 py-3 text-left">ID</th>
                      <th className="px-6 py-3 text-left">Pet</th>
                      <th className="px-6 py-3 text-left">Adopter</th>
                      <th className="px-6 py-3 text-left">Date</th>
                      <th className="px-6 py-3 text-left">Staff</th>
                      <th className="px-6 py-3 text-left">Comments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {adoptions.map(adoption => (
                      <tr key={adoption.adoption_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">{adoption.adoption_id}</td>
                        <td className="px-6 py-4">
                          <span className="font-medium">{adoption.species}</span>
                          <span className="text-gray-500 text-sm"> (ID: {adoption.pet_id})</span>
                        </td>
                        <td className="px-6 py-4">{adoption.adopter_name}</td>
                        <td className="px-6 py-4">{new Date(adoption.adoption_date).toLocaleDateString()}</td>
                        <td className="px-6 py-4">{adoption.staff_name || 'N/A'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{adoption.comments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Staff Tab - Only visible to staff */}
        {activeTab === 'staff' && loginForm.userType === 'staff' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Staff Members</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {staff.map(member => (
                <div key={member.staff_id} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-2xl">
                      👤
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">{member.name}</h3>
                      <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                        {member.role}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2 text-gray-600 text-sm">
                    <p><strong>Contact:</strong> {member.contact}</p>
                    <p><strong>Shelter:</strong> {shelters.find(s => s.shelter_id === member.shelter_id)?.name || 'N/A'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Adoption Form Modal */}
        {showAdoptionForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-8 max-w-md w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Adoption Form</h2>
              <div className="mb-4 p-4 bg-purple-50 rounded-lg">
                <p className="text-sm text-gray-600">Adopting: <strong>{selectedPet?.breed_name}</strong></p>
                <p className="text-sm text-gray-600">{selectedPet?.species} • {selectedPet?.gender} • {selectedPet?.age} years</p>
              </div>
              <form onSubmit={submitAdoptionForm} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={adoptionFormData.name}
                    onChange={(e) => setAdoptionFormData({...adoptionFormData, name: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Contact Number *</label>
                  <input
                    type="tel"
                    value={adoptionFormData.contact}
                    onChange={(e) => setAdoptionFormData({...adoptionFormData, contact: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter your contact number"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address *</label>
                  <textarea
                    value={adoptionFormData.address}
                    onChange={(e) => setAdoptionFormData({...adoptionFormData, address: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter your complete address"
                    rows="3"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">ID Type *</label>
                  <select
                    value={adoptionFormData.idType}
                    onChange={(e) => setAdoptionFormData({...adoptionFormData, idType: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="Aadhar">Aadhar Card</option>
                    <option value="Passport">Passport</option>
                    <option value="Driving License">Driving License</option>
                    <option value="Voter ID">Voter ID</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">ID Number *</label>
                  <input
                    type="text"
                    value={adoptionFormData.idNumber}
                    onChange={(e) => setAdoptionFormData({...adoptionFormData, idNumber: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter your ID number"
                    required
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-colors"
                  >
                    Submit Adoption
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdoptionForm(false);
                      setAdoptionFormData({
                        name: '',
                        contact: '',
                        address: '',
                        idType: 'Aadhar',
                        idNumber: ''
                      });
                    }}
                    className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}


      </div>
    </div>
  );
};


export default PetAdoptionSystem;