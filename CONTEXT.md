🧪 3. Using the context in a screen
Anywhere you want to access the user, just do:

import { useAuth } from '@/context/AuthContext';

const MyComponent = () => {
  const { user, loading } = useAuth();

  if (loading) return <Text>Loading...</Text>;

  return user ? <Text>Welcome, {user.email}</Text> : <Text>Please log in</Text>;
};