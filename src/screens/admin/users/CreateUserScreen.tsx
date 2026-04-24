import { useState } from "react";
import {
  View,
  TextInput,
  Button,
  Alert,
  StyleSheet,
  Text,
} from "react-native";
import { createUser } from "../../../services/userService";
import { getUser } from "../../../store/authStore";

export default function CreateUserScreen({ navigation }: any) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "CLIENT">("CLIENT");
  const [currentUser, setCurrentUser] = useState<any>(null);

  const handleCreate = async () => {
    if (!username || !email || !password) {
      return Alert.alert("Erreur", "Tous les champs sont obligatoires");
    }

    if (password.length < 8) {
      return Alert.alert("Erreur", "Mot de passe min 8 caractères");
    }

    try {
      const me = await getUser();

      // ❌ ADMIN ne peut pas créer ADMIN
      if (me.role === "ADMIN" && role === "ADMIN") {
        return Alert.alert("Interdit", "Action non autorisée");
      }

      await createUser(username, email, password, role);

      Alert.alert("Succès", "Utilisateur créé");
      navigation.goBack();
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text>Créer utilisateur</Text>

      <TextInput
        placeholder="Username"
        style={styles.input}
        onChangeText={setUsername}
      />

      <TextInput
        placeholder="Email"
        style={styles.input}
        onChangeText={setEmail}
      />

      <TextInput
        placeholder="Password"
        style={styles.input}
        secureTextEntry
        onChangeText={setPassword}
      />

      <Button title="Créer ADMIN" onPress={() => setRole("ADMIN")} />
      <Button title="Créer CLIENT" onPress={() => setRole("CLIENT")} />

      <Button title="Valider" onPress={handleCreate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  input: {
    borderWidth: 1,
    marginBottom: 10,
    padding: 10,
  },
});