import { View, Image, StyleSheet } from "react-native"

export function Splash() {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/svgs/onboarding screen bacground.png")}
        style={styles.image}
        resizeMode="cover"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  image: {
    width: "100%",
    height: "100%",
  },
})
