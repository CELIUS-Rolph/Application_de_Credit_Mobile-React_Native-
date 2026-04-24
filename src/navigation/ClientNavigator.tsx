import { createNativeStackNavigator } from "@react-navigation/native-stack";

import ClientDashboard from "../screens/client/ClientDashboard";
import ClientCreditsScreen from "../screens/client/ClientCreditsScreen";
import ClientPaymentsScreen from "../screens/client/ClientPaymentsScreen";
import ClientProfileScreen from "../screens/client/ClientProfileScreen";

const Stack = createNativeStackNavigator();

export default function ClientNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="ClientDashboard" component={ClientDashboard} options={{ headerShown: false }} />
      <Stack.Screen name="ClientCredits" component={ClientCreditsScreen} options={{ title: 'Mes crédits' }} />
      <Stack.Screen name="ClientPayments" component={ClientPaymentsScreen} options={{ title: 'Mes paiements' }} />
      <Stack.Screen name="ClientProfile" component={ClientProfileScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}