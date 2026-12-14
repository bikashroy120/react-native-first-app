import { useSignIn } from '@clerk/expo'
import { Href, Link, router } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'

const SignIn = () => {
  const { signIn, errors, fetchStatus } = useSignIn()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [code, setCode] = useState('')

  const isLoading = fetchStatus === 'fetching'
  const globalError = errors.global?.[0]
  const globalErrorMessage = globalError ? globalError.longMessage ?? globalError.message : null

  // Session active kore home screen-e niye jay
  const finalizeSignIn = async () => {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          console.log('Pending session task:', session.currentTask)
          return
        }

        const url = decorateUrl('/')
        if (Platform.OS === 'web' && url.startsWith('http')) {
          window.location.href = url
        } else {
          router.replace(url as Href)
        }
      },
    })
  }

  // Notun device (client trust) ba MFA hole email-e code pathay
  const sendEmailCodeIfSupported = async () => {
    const emailCodeFactor = signIn.supportedSecondFactors.find(
      (factor) => factor.strategy === 'email_code',
    )
    if (emailCodeFactor) {
      await signIn.mfa.sendEmailCode()
    }
  }

  const onSignInPress = async () => {
    const { error } = await signIn.password({
      emailAddress: email.trim(),
      password,
    })

    if (error) {
      console.error(JSON.stringify(error, null, 2))
      return
    }

    if (signIn.status === 'complete') {
      await finalizeSignIn()
    } else if (signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') {
      await sendEmailCodeIfSupported()
    } else {
      console.error('Sign-in attempt not complete:', signIn.status)
    }
  }

  const onVerifyPress = async () => {
    const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() })

    if (error) {
      console.error(JSON.stringify(error, null, 2))
      return
    }

    if (signIn.status === 'complete') {
      await finalizeSignIn()
    } else {
      console.error('Verification not complete:', signIn.status)
    }
  }

  const onStartOver = async () => {
    setCode('')
    await signIn.reset()
  }

  // ---------- Verification code screen ----------
  if (signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') {
    const supportsEmailCode = signIn.supportedSecondFactors.some(
      (factor) => factor.strategy === 'email_code',
    )

    return (
      <KeyboardAvoidingView
        className='flex-1 bg-white'
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className='flex-1 justify-center px-6 py-12 bg-white'>
          <Text className='text-3xl font-bold text-gray-800 mb-2 text-center'>
            Verify your account
          </Text>

          {supportsEmailCode ? (
            <>
              <Text className='text-gray-500 mb-8 text-center'>
                We sent a verification code to {email}
              </Text>

              <TextInput
                className='w-full border border-gray-300 rounded-xl px-4 py-3 mb-2 text-center text-lg tracking-widest'
                placeholder='Enter verification code'
                placeholderTextColor='#9CA3AF'
                keyboardType='number-pad'
                autoComplete='one-time-code'
                textContentType='oneTimeCode'
                maxLength={6}
                value={code}
                onChangeText={setCode}
              />
              {errors.fields.code && (
                <Text className='text-red-500 mb-2'>{errors.fields.code.message}</Text>
              )}
              {globalErrorMessage && (
                <Text className='text-red-500 mb-2'>{globalErrorMessage}</Text>
              )}

              <TouchableOpacity
                disabled={isLoading || code.trim().length === 0}
                onPress={onVerifyPress}
                className={`w-full py-4 rounded-xl items-center mt-4 mb-4 ${
                  isLoading || code.trim().length === 0 ? 'bg-blue-300' : 'bg-blue-600'
                }`}
              >
                {isLoading ? (
                  <ActivityIndicator color='white' />
                ) : (
                  <Text className='text-white font-bold text-base'>Verify</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                disabled={isLoading}
                onPress={() => signIn.mfa.sendEmailCode()}
                className='py-2 items-center'
              >
                <Text className='text-blue-600'>I need a new code</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text className='text-gray-500 mb-8 text-center'>
              This account needs a verification method that this app does not support yet.
            </Text>
          )}

          <TouchableOpacity disabled={isLoading} onPress={onStartOver} className='py-2 items-center'>
            <Text className='text-gray-500'>Start over</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    )
  }

  // ---------- Email + password screen ----------
  const canSubmit = email.trim().length > 0 && password.length > 0 && !isLoading

  return (
    <KeyboardAvoidingView
      className='flex-1 bg-white'
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        className='bg-white'
        keyboardShouldPersistTaps='handled'
      >
        <View className='flex-1 justify-center px-6 py-12 bg-white'>
          <Text className='text-3xl font-bold text-gray-800 mb-2 text-center'>Welcome back</Text>
          <Text className='text-gray-500 mb-8 text-center'>Sign in to your account</Text>

          <TextInput
            className='w-full border border-gray-300 rounded-xl px-4 py-3 mb-2'
            placeholder='Email Address'
            placeholderTextColor='#9CA3AF'
            autoCapitalize='none'
            autoCorrect={false}
            autoComplete='email'
            textContentType='emailAddress'
            keyboardType='email-address'
            value={email}
            onChangeText={setEmail}
          />
          {errors.fields.identifier && (
            <Text className='text-red-500 mb-2'>{errors.fields.identifier.message}</Text>
          )}

          <View className='w-full flex-row items-center border border-gray-300 rounded-xl px-4 mt-2 mb-2'>
            <TextInput
              className='flex-1 py-3'
              placeholder='Password'
              placeholderTextColor='#9CA3AF'
              autoCapitalize='none'
              autoComplete='password'
              textContentType='password'
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={() => canSubmit && onSignInPress()}
            />
            <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)} className='pl-3 py-2'>
              <Text className='text-blue-600 font-semibold'>{showPassword ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>
          {errors.fields.password && (
            <Text className='text-red-500 mb-2'>{errors.fields.password.message}</Text>
          )}

          {globalErrorMessage && (
            <Text className='text-red-500 mb-2'>{globalErrorMessage}</Text>
          )}

          <TouchableOpacity
            disabled={!canSubmit}
            onPress={onSignInPress}
            className={`w-full py-4 rounded-xl items-center mt-4 mb-4 ${
              canSubmit ? 'bg-blue-600' : 'bg-blue-300'
            }`}
          >
            {isLoading ? (
              <ActivityIndicator color='white' />
            ) : (
              <Text className='text-white font-bold text-base'>Sign In</Text>
            )}
          </TouchableOpacity>

          <View className='flex-row justify-center'>
            <Text className='text-gray-500'>Don&apos;t have an account?</Text>
            <Link href='/sign-up'>
              <Text className='text-blue-600 font-semibold'> Sign up</Text>
            </Link>
          </View>

          <View nativeID='clerk-captcha' />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

export default SignIn
