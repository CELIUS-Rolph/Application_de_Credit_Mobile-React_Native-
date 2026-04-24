import { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { getUser, subscribe } from "../store/authStore";

import AppNavigator from "./AppNavigator";
import AdminNavigator from "./AdminNavigator";
import ClientNavigator from "./ClientNavigator";

export default function RootNavigator() {
  const [user, setUser] = useState<any>(null);

  const loadUser = async () => {
    const storedUser = await getUser();
    setUser(storedUser);
  };

  useEffect(() => {
    loadUser();

    //écouter les changements login/logout
    subscribe(loadUser);
  }, []);

  return (
    <NavigationContainer>
      {!user ? (
        <AppNavigator />
      ) : user.role === "SUPER_ADMIN" || user.role === "ADMIN" ? (
        <AdminNavigator />
      ) : (
        <ClientNavigator />
      )}
    </NavigationContainer>
  );
}