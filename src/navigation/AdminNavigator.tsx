import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DashboardAdmin from "../screens/admin/DashboardAdmin";

import UsersScreen from "../screens/admin/users/UsersScreen";
import CreateUserScreen from "../screens/admin/users/CreateUserScreen";

import ClientsScreen from "../screens/admin/clients/ClientsScreen";
import CreateClientScreen from "../screens/admin/clients/CreateClientScreen";
import ClientDetailsScreen from "../screens/admin/clients/ClientDetailsScreen";
import EditClientScreen from "../screens/admin/clients/EditClientScreen";

import CreditsScreen from "../screens/admin/credits/CreditsScreen";
import CreateCreditScreen from "../screens/admin/credits/CreateCreditScreen";
import CreditDetailsScreen from "../screens/admin/credits/CreditDetailsScreen";

import PaymentsScreen from "../screens/admin/payments/PaymentsScreen";
import CreatePaymentScreen from "../screens/admin/payments/CreatePaymentScreen";

import ProfileScreen from "../screens/admin/ProfileScreen";

// Écrans client
import ClientDashboard from "../screens/client/ClientDashboard";
import ClientCreditsScreen from "../screens/client/ClientCreditsScreen";
import ClientPaymentsScreen from "../screens/client/ClientPaymentsScreen";
import ClientProfileScreen from "../screens/client/ClientProfileScreen";

const Stack = createNativeStackNavigator();

export default function AdminNavigator() {
  return (
    <Stack.Navigator>
      {/* Écrans admin */}
      <Stack.Screen name="DashboardAdmin" component={DashboardAdmin} options={{ headerShown: false }} />
      <Stack.Screen name="Users" component={UsersScreen} options={{ headerShown: false }} />
      <Stack.Screen name="CreateUser" component={CreateUserScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Clients" component={ClientsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="CreateClient" component={CreateClientScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ClientDetails" component={ClientDetailsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Credits" component={CreditsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="CreateCredit" component={CreateCreditScreen} options={{ headerShown: false }} />
      <Stack.Screen name="CreditDetails" component={CreditDetailsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Payments" component={PaymentsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="CreatePayment" component={CreatePaymentScreen} options={{ headerShown: false }} />
      <Stack.Screen name="EditClient" component={EditClientScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />

      {/* Écrans client */}
      <Stack.Screen name="ClientDashboard" component={ClientDashboard} options={{ headerShown: false }} />
      <Stack.Screen name="ClientCredits" component={ClientCreditsScreen} options={{ title: 'Mes crédits' }} />
      <Stack.Screen name="ClientPayments" component={ClientPaymentsScreen} options={{ title: 'Mes paiements' }} />
      <Stack.Screen name="ClientProfile" component={ClientProfileScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}