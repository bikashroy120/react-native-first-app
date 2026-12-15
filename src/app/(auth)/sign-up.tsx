import { useAuth, useSignUp } from '@clerk/expo'
import { Link, router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native'

const SignUp = () => {

  const { signUp, errors, fetchStatus } = useSignUp()
  const { isSignedIn } = useAuth()

  const [fristName, setFristName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")

  const isLoading = fetchStatus === "fetching";

  const onSignUpPress = async () => {
    const { error } = await signUp.password({
      emailAddress: email,
      password,
      firstName: fristName,
      lastName,
    })

    if (error) {
      console.error(JSON.stringify(error, null, 2))
    }

    if (!error) await signUp.verifications.sendEmailCode();
  }

  const onVerifyPress = async () => {
    await signUp.verifications.verifyEmailCode({
      code,
    })

    if (signUp.status === "complete") {
      await signUp.finalize({
        navigate: ({ decorateUrl }) => {
          const url = decorateUrl("/")
          router.replace(url as any);
        }
      })
    }
  }

  if (isSignedIn) {
    return null;
  }

  if (signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0
  ) {
    return (
      <View className=' flex-1 items-center justify-center px-6 py-12 bg-white'>
        <Text className='text-3xl font-bold text-gray-800 mb-2'>
          Verify your account
        </Text>
        <Text>
          we send a code to {email}
        </Text>
        <TextInput
          className='flex-1 border border-gray-300 rounded-xl px-4 py-3 mb-4'
          placeholder='Enter Verification code'
          placeholderTextColor="#9CA3AF"
          keyboardType='number-pad'
          value={code}
          onChangeText={setCode}

        />
        {errors.fields.code && (
          <Text className=' text-red-500 mb-4'>{errors.fields.code.message}</Text>
        )}

        <TouchableOpacity disabled={isLoading}
          onPress={() => onVerifyPress()}
          className=' w-full bg-blue-600 py-4 rounded-xl items-center mb-4'
        >
          {isLoading ? (
            <ActivityIndicator color={"white"} />
          ) : (
            <Text className=' text-white font-bold text-base'>Verify</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => signUp.verifications.sendEmailCode()} className='py-2'>
          <Text className=' text-blue-600'>I need a new code</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      className=' bg-white'
      keyboardShouldPersistTaps="handled"
    >
      <View className=' flex-1 items-center justify-center px-6 py-12 bg-white'>
        <Text className='text-3xl font-bold text-gray-800 mb-2'>Create Account</Text>
        <Text>
          Find your dream home today
        </Text>

        <View className=' flex-grow gap-3 mb-4'>
          <TextInput
            className='flex-1 border border-gray-300 rounded-xl px-4 py-3'
            placeholder='Frist Name'
            placeholderTextColor="#9CA3AF"
            autoCapitalize='words'
            value={fristName}
            onChangeText={setFristName}
          />

          <TextInput
            className='flex-1 border border-gray-300 rounded-xl px-4 py-3'
            placeholder='Last Name'
            placeholderTextColor="#9CA3AF"
            autoCapitalize='words'
            value={lastName}
            onChangeText={setLastName}
          />
        </View>

        <TextInput
          className='flex-1 border border-gray-300 rounded-xl px-4 py-3 mb-4'
          placeholder='Email Address'
          placeholderTextColor="#9CA3AF"
          autoCapitalize='none'
          keyboardType='email-address'
          value={email}
          onChangeText={setEmail}

        />

        {errors.fields.emailAddress && (
          <Text className=' text-red-500 mb-4'>{errors.fields.emailAddress.message}</Text>
        )}

        <TextInput
          className='flex-1 border border-gray-300 rounded-xl px-4 py-3 mb-4'
          placeholder='Password'
          placeholderTextColor="#9CA3AF"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        {errors.fields.password && (
          <Text className=' text-red-500 mb-4'>{errors.fields.password.message}</Text>
        )}

        <TouchableOpacity disabled={isLoading}
          onPress={onSignUpPress}
          className=' w-full bg-blue-600 py-4 rounded-xl items-center mb-4'
        >
          {isLoading ? (
            <ActivityIndicator color={"white"} />
          ) : (
            <Text className=' text-white font-bold text-base'>Sign Up</Text>
          )}
        </TouchableOpacity>

        <View className=' flex-row justify-center'>
          <Text className=' text-gray-500'>
            Already have a account
          </Text>
          <Link href="/sign-in">
            <Text className="text-blue-600 font-semibold"> Sign In</Text>
          </Link>
        </View>

        <View nativeID='clerk-captcha' />
      </View>
    </ScrollView>
  )
}

export default SignUp