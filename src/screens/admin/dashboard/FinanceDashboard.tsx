import { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { getFinancialDashboard } from "../../../services/paymentService";

export default function FinanceDashboard() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      const res = await getFinancialDashboard();
      setData(res);
    };

    load();
  }, []);

  if (!data) return <Text>Chargement...</Text>;

  return (
    <View style={{ padding: 15 }}>
      <Text style={{ fontSize: 20, fontWeight: "bold" }}>
        📊 Dashboard Financier
      </Text>

      <Text>Total encaissé: {data.totalPaid} GdessS</Text>
      <Text>Total crédits: {data.totalCredits} GdessS</Text>
      <Text>Restant: {data.remaining} GdessS</Text>
    </View>
  );
}