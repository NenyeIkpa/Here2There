import {
  ScrollView,
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from "react-native";
import { icons, images } from "@/constants";
import InputField from "@/components/InputField";
import { useState } from "react";
import CustomButton from "@/components/CustomButton";
import { Link, router } from "expo-router";
import OAuth from "@/components/OAuth";
import { useSignUp } from "@clerk/clerk-expo";
import { ReactNativeModal } from "react-native-modal";

const SignUp = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const { isLoaded, signUp, setActive } = useSignUp();
  const [verification, setVerification] = useState({
    state: "default",
    error: "",
    code: "",
  });

  // Handle submission of sign-up form
  const onSignUpPress = async () => {
    if (!isLoaded) return;
    setLoading(true);

    // Start sign-up process using email and password provided
    try {
      await signUp.create({
        emailAddress: form.email,
        password: form.password,
      });

      // Send user an email with verification code
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });

      // Set 'pendingVerification' to true to display second form
      // and capture code
      setVerification({ ...verification, state: "pending" });
    } catch (err: any) {
      // See https://clerk.com/docs/guides/development/custom-flows/error-handling
      // for more info on error handling
      console.log(JSON.stringify(err, null, 2));
      if (
        err.errors[0].code === "form_password_pwned" ||
        err.errors[0].code === "form_password_length_too_short" ||
        form.password.includes(form.name)
      ) {
        Alert.alert(
          "Passwords must be a minimum of 8 characters, contain at least one special character, and must not include your name.",
        );
      } else {
        Alert.alert(err.errors[0].message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle submission of verification form
  const onVerifyPress = async () => {
    if (!isLoaded) return;
    setLoading(true);
    try {
      // Use the code the user provided to attempt verification
      const signUpAttempt = await signUp.attemptEmailAddressVerification({
        code: verification.code,
      });

      // If verification was completed, set the session to active
      // and redirect the user
      if (signUpAttempt.status === "complete") {
        // TODO: Create a db user
        await setActive({
          session: signUpAttempt.createdSessionId,
          navigate: async ({ session }) => {
            if (session?.currentTask) {
              // Check for tasks and navigate to custom UI to help users resolve them
              // See https://clerk.com/docs/guides/development/custom-flows/authentication/session-tasks
              console.log(session?.currentTask);
              return;
            }

            router.replace("/(root)/(tabs)/home");
          },
        });
        setVerification({ ...verification, state: "success" });
      } else {
        // If the status is not complete, check why. User may need to
        // complete further steps.
        setVerification({
          ...verification,
          error: "Verification failed.",
          state: "failed",
        });
        console.error(JSON.stringify(signUpAttempt, null, 2));
      }
    } catch (err: any) {
      // See https://clerk.com/docs/guides/development/custom-flows/error-handling
      // for more info on error handling
      setVerification({
        ...verification,
        error: err.errors[0].longMessage,
        state: "failed",
      });
      console.error(JSON.stringify(err, null, 2));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="flex-1 bg-white">
        <View className="relative w-full h-[250px]">
          <Image source={images.signUpCar} className="z-0 w-full h-[250px]" />
          <Text className="text-2xl text-black font-JakartaSemiBold absolute bottom-5 left-5">
            Create your account
          </Text>
        </View>
        <View className="p-5">
          <InputField
            label={"Name"}
            placeholder={"Enter your name"}
            icon={icons.person}
            value={form.name}
            onChangeText={(value: any) => setForm({ ...form, name: value })}
          />
          <InputField
            label={"Email"}
            placeholder={"Enter your email"}
            icon={icons.email}
            value={form.email}
            onChangeText={(value: any) => setForm({ ...form, email: value })}
          />
          <InputField
            label={"Password"}
            placeholder={"Enter your password"}
            icon={icons.lock}
            secureTextEntry
            value={form.password}
            onChangeText={(value: any) => setForm({ ...form, password: value })}
          />
          <CustomButton
            title={
              verification.state === "success"
                ? "Verified ✅"
                : loading
                  ? "Loading..."
                  : "Sign Up"
            }
            onPress={onSignUpPress}
            className={"mt-6"}
          />
          <OAuth />
          <Link
            href="/(auth)/sign-in"
            className={"text-lg text-center text-general-200 mt-10"}
          >
            <Text>Already have an account? </Text>
            <Text className={"text-primary-500"}>Log In</Text>
          </Link>
        </View>
        {/* Verification Modal*/}
        <ReactNativeModal
          isVisible={verification.state === "pending"}
          onModalHide={() => {
            if (verification.state === "success") setVerified(true);
          }}
        >
          <View className="bg-white px-7 py-9 rounded-2xl min-h-[300px]">
            <Text className="text-2xl font-JakartaExtraBoldBold -mb-2">
              Verification
            </Text>
            <Text className="text-base font-Jakarta mb-5">
              We've sent a verification code to {form.email}
            </Text>
            <InputField
              label="Code"
              icon={icons.lock}
              placeholder="12345"
              value={verification.code}
              keyboardType="numeric"
              onChangeText={(code) =>
                setVerification({ ...verification, code })
              }
            />
            {verification.error && (
              <Text className={"text-red-500 text-sm mt-1"}>
                {verification.error}
              </Text>
            )}
            <CustomButton
              title={loading ? "Loading..." : "Verify email"}
              onPress={onVerifyPress}
              className="mt-5 bg-success-500"
            />
          </View>
        </ReactNativeModal>
        {/*<ReactNativeModal isVisible={verified}>*/}
        {/*  <View className="bg-white px-7 py-9 rounded-2xl min-h-[300px]">*/}
        {/*    <Image*/}
        {/*      source={images.check}*/}
        {/*      className="w-[110px] h-[110px] mx-auto my-5"*/}
        {/*    />*/}
        {/*    <Text className="text-3xl font-JakartaBold text-center">*/}
        {/*      Verified!*/}
        {/*    </Text>*/}
        {/*    <Text className="text-base font-Jakarta text-center mt-2">*/}
        {/*      You have successfully verified your account.*/}
        {/*    </Text>*/}
        {/*    <CustomButton*/}
        {/*      title="Browse Home"*/}
        {/*      onPress={() => router.push("/(root)/(tabs)/home")}*/}
        {/*      className="mt-5"*/}
        {/*    />*/}
        {/*  </View>*/}
        {/*</ReactNativeModal>*/}
      </View>
    </ScrollView>
  );
};

export default SignUp;
