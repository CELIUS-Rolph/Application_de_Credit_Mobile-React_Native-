import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Button,
  Alert,
  StyleSheet,
} from "react-native";
import { getUsers, toggleUserStatus } from "../../../services/userService";
import { getUser } from "../../../store/authStore";

export default function UsersScreen({ navigation }: any) {
  const [users, setUsers] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const loadUsers = async () => {
    const data = await getUsers();
    setUsers(data);
  };

  useEffect(() => {
    loadUsers();

    const loadCurrent = async () => {
      const user = await getUser();
      setCurrentUser(user);
    };

    loadCurrent();
  }, []);

  const handleToggle = async (user: any) => {
    // ❌ empêcher modification du SUPER_ADMIN
    if (user.role === "SUPER_ADMIN") {
      return Alert.alert("Interdit", "Impossible de modifier le Super Admin");
    }

    // ❌ ADMIN ne peut pas toucher ADMIN
    if (
      currentUser.role === "ADMIN" &&
      user.role === "ADMIN"
    ) {
      return Alert.alert("Interdit", "Action non autorisée");
    }

    try {
      await toggleUserStatus(user.id, !user.is_active);
      loadUsers();
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    }
  };

  const renderItem = ({ item }: any) => (
    <View style={styles.card}>
      <Text>{item.username}</Text>
      <Text>{item.email}</Text>
      <Text>{item.role}</Text>
      <Text>{item.is_active ? "Actif" : "Désactivé"}</Text>

      <Button
        title={item.is_active ? "Désactiver" : "Activer"}
        onPress={() => handleToggle(item)}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, padding: 10 }}>
      <Button
        title="Ajouter utilisateur"
        onPress={() => navigation.navigate("CreateUser")}
      />

      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 15,
    borderWidth: 1,
    marginBottom: 10,
    borderRadius: 8,
  },
});