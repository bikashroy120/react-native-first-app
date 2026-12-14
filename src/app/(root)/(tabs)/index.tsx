import { useAuth } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

const HomeScreen = () => {

  const { signOut } = useAuth()
  const router = useRouter()
  const handelSignOut = async () => {
    try {
      await signOut()
      router.replace("/sign-in");

    } catch (error) {
      console.error("logout problem", error)
    }
  }


  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Text className="text-xl font-bold">Home</Text>
      <TouchableOpacity
        onPress={() => handelSignOut()}
        className=' bg-red-500 py-2 px-4'>
        <Text className=' text-lg font-bold text-white'>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
};

export default HomeScreen;
