import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Redirect } from "expo-router";

const Home = () => {
  return <Redirect href={"/welcome"} />;
};

export default Home;
