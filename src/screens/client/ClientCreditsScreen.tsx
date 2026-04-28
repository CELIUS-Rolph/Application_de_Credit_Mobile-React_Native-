// import { useEffect, useState, useCallback } from "react";
// import {
//   View,
//   Text,
//   FlatList,
//   ActivityIndicator,
//   StyleSheet,
//   RefreshControl,
//   TouchableOpacity,
//   Alert,
//   Dimensions,
// } from "react-native";
// import { useFocusEffect, useNavigation } from "@react-navigation/native";
// import { Ionicons } from "@expo/vector-icons";
// import { LinearGradient } from "expo-linear-gradient";
// import * as Print from "expo-print";
// import * as Sharing from "expo-sharing";
// import { supabase } from "../../services/supabase";

// const { width } = Dimensions.get("window");

// export default function ClientCreditsScreen() {
//   const navigation = useNavigation();
//   const [credits, setCredits] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);

//   const loadCredits = async () => {
//     try {
//       setLoading(true);
//       const {
//         data: { user },
//       } = await supabase.auth.getUser();
//       if (!user) return;

//       const { data: client } = await supabase
//         .from("clients")
//         .select("id")
//         .eq("user_id", user.id)
//         .single();
//       if (!client) return;

//       const { data: creditsData } = await supabase
//         .from("credits")
//         .select("*, payments(amount)")
//         .eq("client_id", client.id)
//         .order("created_at", { ascending: false });

//       const enriched = (creditsData || []).map((credit) => {
//         const totalPaid = (credit.payments || []).reduce(
//           (sum: number, p: any) => sum + Number(p.amount),
//           0
//         );
//         return {
//           ...credit,
//           totalPaid,
//           remaining: Number(credit.total_amount) - totalPaid,
//         };
//       });

//       setCredits(enriched);
//     } catch (error) {
//       console.log(error);
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   useFocusEffect(
//     useCallback(() => {
//       loadCredits();
//     }, [])
//   );

//   // Génération PDF avec palette mise à jour
//   const generateCreditPDF = async (credit: any) => {
//     try {
//       const html = `
//         <html>
//         <head>
//           <style>
//             body { font-family: Arial, sans-serif; padding: 30px; background: #F3F4F6; }
//             .header { background: linear-gradient(135deg, #1E3A5F, #3B82F6); color: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; text-align: center; }
//             .header h1 { margin: 0; font-size: 28px; }
//             .header p { margin: 5px 0 0; opacity: 0.9; }
//             .card { background: white; border-radius: 16px; padding: 25px; margin-bottom: 25px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
//             .section-title { color: #374151; font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 2px solid #E5E7EB; padding-bottom: 10px; }
//             .info-row { display: flex; margin-bottom: 12px; }
//             .info-label { width: 150px; color: #6B7280; font-weight: 500; }
//             .info-value { color: #374151; font-weight: 600; flex: 1; }
//             .total-box { background: #ECFDF5; border: 2px solid #10B981; border-radius: 12px; padding: 20px; text-align: center; margin-top: 20px; }
//             .total-amount { font-size: 36px; font-weight: bold; color: #10B981; }
//             .total-label { color: #6B7280; font-size: 14px; margin-top: 5px; }
//             .footer { text-align: center; margin-top: 40px; color: #9CA3AF; font-size: 12px; }
//           </style>
//         </head>
//         <body>
//           <div class="header">
//             <h1>🏗️ ROLPH APP DE CREDIT</h1>
//             <p>Fiche de crédit</p>
//           </div>
          
//           <div class="card">
//             <div class="section-title">📌 Détails</div>
//             <div class="info-row">
//               <span class="info-label">Produit</span>
//               <span class="info-value">${credit.product || "Non spécifié"}</span>
//             </div>
//             <div class="info-row">
//               <span class="info-label">Quantité</span>
//               <span class="info-value">${credit.quantity || 0}</span>
//             </div>
//             <div class="info-row">
//               <span class="info-label">Prix unitaire</span>
//               <span class="info-value">${Number(credit.unit_price || 0).toLocaleString()} Gdes</span>
//             </div>
//             <div class="info-row">
//               <span class="info-label">Date</span>
//               <span class="info-value">${new Date(credit.created_at).toLocaleDateString("fr-FR")}</span>
//             </div>
//           </div>

//           <div class="card">
//             <div class="section-title">💰 Récapitulatif</div>
//             <div class="info-row">
//               <span class="info-label">Total crédit</span>
//               <span class="info-value">${Number(credit.total_amount).toLocaleString()} Gdes</span>
//             </div>
//             <div class="info-row">
//               <span class="info-label">Déjà payé</span>
//               <span class="info-value" style="color: #10B981;">${Number(credit.totalPaid).toLocaleString()} Gdes</span>
//             </div>
//             <div class="info-row">
//               <span class="info-label">Reste à payer</span>
//               <span class="info-value" style="color: ${credit.remaining > 0 ? '#EF4444' : '#10B981'};">${Number(credit.remaining).toLocaleString()} Gdes</span>
//             </div>
//           </div>

//           <div class="footer">
//             Document généré le ${new Date().toLocaleDateString("fr-FR")} - ROLPH APP DE CREDIT v1.0
//           </div>
//         </body>
//         </html>
//       `;

//       const { uri } = await Print.printToFileAsync({ html });
//       await Sharing.shareAsync(uri);
//     } catch (error: any) {
//       console.log(error);
//       Alert.alert("Erreur", "Impossible de générer le PDF");
//     }
//   };

//   if (loading && !refreshing) {
//     return (
//       <View style={styles.center}>
//         <ActivityIndicator size="large" color="#1E3A5F" />
//       </View>
//     );
//   }

//   // Statistiques rapides
//   const totalAmount = credits.reduce((sum, c) => sum + Number(c.total_amount), 0);
//   const totalRemaining = credits.reduce((sum, c) => sum + c.remaining, 0);

//   const renderItem = ({ item }: any) => {
//     const progress = item.total_amount > 0 ? (item.totalPaid / item.total_amount) * 100 : 0;
//     const isPaid = item.remaining === 0;

//     return (
//       <View style={styles.card}>
//         <LinearGradient
//           colors={["#FFFFFF", "#F9FAFB"]}
//           style={styles.cardGradient}
//         >
//           {/* En-tête avec produit et statut */}
//           <View style={styles.cardHeader}>
//             <View style={{ flex: 1 }}>
//               <Text style={styles.product}>{item.product}</Text>
//               <Text style={styles.quantity}>
//                 {item.quantity} x {Number(item.unit_price).toLocaleString()} Gdes
//               </Text>
//             </View>
//             <View style={[styles.statusBadge, { backgroundColor: isPaid ? "#D1FAE5" : "#FEF3C7" }]}>
//               <Ionicons
//                 name={isPaid ? "checkmark-circle" : "time-outline"}
//                 size={14}
//                 color={isPaid ? "#059669" : "#D97706"}
//               />
//               <Text style={[styles.statusText, { color: isPaid ? "#059669" : "#D97706" }]}>
//                 {isPaid ? "Payé" : "En cours"}
//               </Text>
//             </View>
//           </View>

//           {/* Montants */}
//           <View style={styles.amountsRow}>
//             <View style={styles.amountBox}>
//               <Text style={styles.amountLabel}>Total</Text>
//               <Text style={styles.amountValue}>
//                 {Number(item.total_amount).toLocaleString()}
//               </Text>
//             </View>
//             <View style={styles.amountBox}>
//               <Text style={styles.amountLabel}>Payé</Text>
//               <Text style={[styles.amountValue, { color: "#10B981" }]}>
//                 {Number(item.totalPaid).toLocaleString()}
//               </Text>
//             </View>
//             <View style={styles.amountBox}>
//               <Text style={styles.amountLabel}>Reste</Text>
//               <Text style={[styles.amountValue, { color: item.remaining > 0 ? "#EF4444" : "#10B981" }]}>
//                 {Number(item.remaining).toLocaleString()}
//               </Text>
//             </View>
//           </View>

//           {/* Barre de progression */}
//           <View style={styles.progressContainer}>
//             <View style={styles.progressBar}>
//               <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: isPaid ? "#10B981" : "#F59E0B" }]} />
//             </View>
//             <Text style={styles.progressText}>{Math.round(progress)}% remboursé</Text>
//           </View>

//           {/* Bouton PDF avec style charte */}
//           <TouchableOpacity
//             style={styles.pdfButton}
//             onPress={() => generateCreditPDF(item)}
//           >
//             <Ionicons name="document-text-outline" size={18} color="#F59E0B" />
//             <Text style={styles.pdfButtonText}>Télécharger la fiche</Text>
//           </TouchableOpacity>
//         </LinearGradient>
//       </View>
//     );
//   };

//   return (
//     <View style={styles.container}>
//       {/* Header professionnel */}
//       <LinearGradient
//         colors={['#1E3A5F', '#3B82F6']}
//         start={{ x: 0, y: 1 }}
//         end={{ x: 1, y: 0 }}
//         style={styles.header}
//       >
//         <View style={styles.headerContent}>
//           <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
//             <Ionicons name="arrow-back" size={24} color="#fff" />
//           </TouchableOpacity>
//           <View style={styles.headerTitleContainer}>
//             <Text style={styles.headerTitle}>Mes crédits</Text>
//             <Text style={styles.headerSubtitle}>
//               {credits.length} crédit{credits.length > 1 ? 's' : ''} · Reste à payer : {totalRemaining.toLocaleString()} Gdes
//             </Text>
//           </View>
//         </View>
//         {/* Stats rapides */}
//         <View style={styles.quickStats}>
//           <View style={styles.quickStat}>
//             <Text style={styles.quickStatValue}>{credits.length}</Text>
//             <Text style={styles.quickStatLabel}>Total crédits</Text>
//           </View>
//           <View style={styles.quickStatDivider} />
//           <View style={styles.quickStat}>
//             <Text style={styles.quickStatValue}>{totalAmount.toLocaleString()} Gdes</Text>
//             <Text style={styles.quickStatLabel}>Montant total</Text>
//           </View>
//           <View style={styles.quickStatDivider} />
//           <View style={styles.quickStat}>
//             <Text style={styles.quickStatValue}>{totalRemaining.toLocaleString()} Gdes</Text>
//             <Text style={styles.quickStatLabel}>Reste à payer</Text>
//           </View>
//         </View>
//       </LinearGradient>

//       <FlatList
//         data={credits}
//         keyExtractor={(item) => item.id}
//         contentContainerStyle={styles.listContent}
//         refreshControl={
//           <RefreshControl
//             refreshing={refreshing}
//             onRefresh={() => {
//               setRefreshing(true);
//               loadCredits();
//             }}
//             colors={["#F59E0B"]}
//             tintColor="#F59E0B"
//           />
//         }
//         renderItem={renderItem}
//         ListEmptyComponent={
//           <View style={styles.emptyContainer}>
//             <Ionicons name="document-outline" size={48} color="#CBD5E1" />
//             <Text style={styles.emptyText}>Aucun crédit enregistré</Text>
//           </View>
//         }
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: "#F3F4F6" },
//   center: { flex: 1, justifyContent: "center", alignItems: "center" },
//   header: {
//     paddingTop: 60,
//     paddingBottom: 20,
//     paddingHorizontal: 20,
//     borderBottomLeftRadius: 30,
//     borderBottomRightRadius: 30,
//     shadowColor: '#1E3A5F',
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.15,
//     shadowRadius: 12,
//     elevation: 8,
//     marginBottom: 10,
//   },
//   headerContent: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 16,
//   },
//   backButton: {
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     backgroundColor: 'rgba(255,255,255,0.15)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },
//   headerTitleContainer: {
//     flex: 1,
//   },
//   headerTitle: {
//     fontSize: 24,
//     fontWeight: '800',
//     color: '#FFFFFF',
//     letterSpacing: -0.5,
//   },
//   headerSubtitle: {
//     fontSize: 14,
//     color: '#E0E7FF',
//     marginTop: 2,
//   },
//   quickStats: {
//     flexDirection: 'row',
//     backgroundColor: 'rgba(255,255,255,0.15)',
//     borderRadius: 16,
//     padding: 16,
//   },
//   quickStat: {
//     flex: 1,
//     alignItems: 'center',
//   },
//   quickStatValue: {
//     fontSize: 18,
//     fontWeight: '800',
//     color: '#FFFFFF',
//     marginBottom: 4,
//   },
//   quickStatLabel: {
//     fontSize: 12,
//     color: '#E0E7FF',
//   },
//   quickStatDivider: {
//     width: 1,
//     backgroundColor: 'rgba(255,255,255,0.2)',
//   },
//   listContent: { padding: 16, paddingTop: 8 },
//   card: {
//     borderRadius: 16,
//     marginBottom: 16,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.05,
//     shadowRadius: 12,
//     elevation: 3,
//     overflow: "hidden",
//     borderWidth: 1,
//     borderColor: "#E5E7EB",
//   },
//   cardGradient: {
//     padding: 18,
//   },
//   cardHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "flex-start",
//     marginBottom: 16,
//   },
//   product: {
//     fontSize: 18,
//     fontWeight: "700",
//     color: "#374151",
//     marginBottom: 4,
//   },
//   quantity: {
//     fontSize: 13,
//     color: "#6B7280",
//   },
//   statusBadge: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 10,
//     paddingVertical: 4,
//     borderRadius: 12,
//     gap: 4,
//   },
//   statusText: {
//     fontSize: 12,
//     fontWeight: "600",
//   },
//   amountsRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginBottom: 16,
//     backgroundColor: "#F9FAFB",
//     borderRadius: 14,
//     padding: 12,
//   },
//   amountBox: {
//     alignItems: "center",
//     flex: 1,
//   },
//   amountLabel: {
//     fontSize: 12,
//     color: "#6B7280",
//     marginBottom: 4,
//   },
//   amountValue: {
//     fontSize: 18,
//     fontWeight: "700",
//     color: "#374151",
//   },
//   progressContainer: {
//     marginBottom: 16,
//   },
//   progressBar: {
//     height: 8,
//     backgroundColor: "#E5E7EB",
//     borderRadius: 10,
//     overflow: "hidden",
//     marginBottom: 6,
//   },
//   progressFill: {
//     height: "100%",
//     borderRadius: 10,
//   },
//   progressText: {
//     fontSize: 12,
//     color: "#6B7280",
//     textAlign: "right",
//   },
//   pdfButton: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: "#FFF7ED",
//     borderRadius: 12,
//     paddingVertical: 10,
//     gap: 8,
//     borderWidth: 1,
//     borderColor: "#FED7AA",
//   },
//   pdfButtonText: {
//     color: "#F59E0B",
//     fontWeight: "600",
//     fontSize: 14,
//   },
//   emptyContainer: {
//     alignItems: "center",
//     marginTop: 80,
//   },
//   emptyText: {
//     marginTop: 12,
//     color: "#9CA3AF",
//     fontSize: 16,
//   },
// });















import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Dimensions,
} from "react-native";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { supabase } from "../../services/supabase";

const { width } = Dimensions.get("window");

export default function ClientCreditsScreen() {
  const navigation = useNavigation();
  const route = useRoute<any>(); // ← correction ici
  const clientIdParam = route.params?.clientId;

  const [credits, setCredits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCredits = async () => {
    try {
      setLoading(true);

      if (clientIdParam) {
        const { data: creditsData } = await supabase
          .from("credits")
          .select("*, payments(amount)")
          .eq("client_id", clientIdParam)
          .order("created_at", { ascending: false });

        const enriched = (creditsData || []).map((credit) => {
          const totalPaid = (credit.payments || []).reduce(
            (sum: number, p: any) => sum + Number(p.amount),
            0
          );
          return {
            ...credit,
            totalPaid,
            remaining: Number(credit.total_amount) - totalPaid,
          };
        });

        setCredits(enriched);
        setRefreshing(false);
        return;
      }

      // Mode client connecté
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: client } = await supabase
        .from("clients")
        .select("id")
        .eq("user_id", user.id)
        .single();
      if (!client) return;

      const { data: creditsData } = await supabase
        .from("credits")
        .select("*, payments(amount)")
        .eq("client_id", client.id)
        .order("created_at", { ascending: false });

      const enriched = (creditsData || []).map((credit) => {
        const totalPaid = (credit.payments || []).reduce(
          (sum: number, p: any) => sum + Number(p.amount),
          0
        );
        return {
          ...credit,
          totalPaid,
          remaining: Number(credit.total_amount) - totalPaid,
        };
      });

      setCredits(enriched);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadCredits();
    }, [clientIdParam])
  );

  const generateCreditPDF = async (credit: any) => {
    try {
      const html = `
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; background: #F3F4F6; }
            .header { background: linear-gradient(135deg, #1E3A5F, #3B82F6); color: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 5px 0 0; opacity: 0.9; }
            .card { background: white; border-radius: 16px; padding: 25px; margin-bottom: 25px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .section-title { color: #374151; font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 2px solid #E5E7EB; padding-bottom: 10px; }
            .info-row { display: flex; margin-bottom: 12px; }
            .info-label { width: 150px; color: #6B7280; font-weight: 500; }
            .info-value { color: #374151; font-weight: 600; flex: 1; }
            .total-box { background: #ECFDF5; border: 2px solid #10B981; border-radius: 12px; padding: 20px; text-align: center; margin-top: 20px; }
            .total-amount { font-size: 36px; font-weight: bold; color: #10B981; }
            .total-label { color: #6B7280; font-size: 14px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 40px; color: #9CA3AF; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🏗️ ROLPH APP DE CREDIT</h1>
            <p>Fiche de crédit</p>
          </div>
          
          <div class="card">
            <div class="section-title">📌 Détails</div>
            <div class="info-row">
              <span class="info-label">Produit</span>
              <span class="info-value">${credit.product || "Non spécifié"}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Quantité</span>
              <span class="info-value">${credit.quantity || 0}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Prix unitaire</span>
              <span class="info-value">${Number(credit.unit_price || 0).toLocaleString()} Gdes</span>
            </div>
            <div class="info-row">
              <span class="info-label">Date</span>
              <span class="info-value">${new Date(credit.created_at).toLocaleDateString("fr-FR")}</span>
            </div>
          </div>

          <div class="card">
            <div class="section-title">💰 Récapitulatif</div>
            <div class="info-row">
              <span class="info-label">Total crédit</span>
              <span class="info-value">${Number(credit.total_amount).toLocaleString()} Gdes</span>
            </div>
            <div class="info-row">
              <span class="info-label">Déjà payé</span>
              <span class="info-value" style="color: #10B981;">${Number(credit.totalPaid).toLocaleString()} Gdes</span>
            </div>
            <div class="info-row">
              <span class="info-label">Reste à payer</span>
              <span class="info-value" style="color: ${credit.remaining > 0 ? '#EF4444' : '#10B981'};">${Number(credit.remaining).toLocaleString()} Gdes</span>
            </div>
          </div>

          <div class="footer">
            Document généré le ${new Date().toLocaleDateString("fr-FR")} - ROLPH APP DE CREDIT v1.0
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error: any) {
      console.log(error);
      Alert.alert("Erreur", "Impossible de générer le PDF");
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A5F" />
      </View>
    );
  }

  const totalAmount = credits.reduce((sum, c) => sum + Number(c.total_amount), 0);
  const totalRemaining = credits.reduce((sum, c) => sum + c.remaining, 0);

  const renderItem = ({ item }: any) => {
    const progress = item.total_amount > 0 ? (item.totalPaid / item.total_amount) * 100 : 0;
    const isPaid = item.remaining === 0;

    return (
      <View style={styles.card}>
        <LinearGradient
          colors={["#FFFFFF", "#F9FAFB"]}
          style={styles.cardGradient}
        >
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.product}>{item.product}</Text>
              <Text style={styles.quantity}>
                {item.quantity} x {Number(item.unit_price).toLocaleString()} Gdes
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: isPaid ? "#D1FAE5" : "#FEF3C7" }]}>
              <Ionicons
                name={isPaid ? "checkmark-circle" : "time-outline"}
                size={14}
                color={isPaid ? "#059669" : "#D97706"}
              />
              <Text style={[styles.statusText, { color: isPaid ? "#059669" : "#D97706" }]}>
                {isPaid ? "Payé" : "En cours"}
              </Text>
            </View>
          </View>

          <View style={styles.amountsRow}>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Total</Text>
              <Text style={styles.amountValue}>
                {Number(item.total_amount).toLocaleString()}
              </Text>
            </View>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Payé</Text>
              <Text style={[styles.amountValue, { color: "#10B981" }]}>
                {Number(item.totalPaid).toLocaleString()}
              </Text>
            </View>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Reste</Text>
              <Text style={[styles.amountValue, { color: item.remaining > 0 ? "#EF4444" : "#10B981" }]}>
                {Number(item.remaining).toLocaleString()}
              </Text>
            </View>
          </View>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: isPaid ? "#10B981" : "#F59E0B" }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(progress)}% remboursé</Text>
          </View>

          <TouchableOpacity
            style={styles.pdfButton}
            onPress={() => generateCreditPDF(item)}
          >
            <Ionicons name="document-text-outline" size={18} color="#F59E0B" />
            <Text style={styles.pdfButtonText}>Télécharger la fiche</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1E3A5F', '#3B82F6']}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Crédits</Text>
            <Text style={styles.headerSubtitle}>
              {credits.length} crédit{credits.length > 1 ? 's' : ''} · Reste à payer : {totalRemaining.toLocaleString()} Gdes
            </Text>
          </View>
        </View>
        <View style={styles.quickStats}>
          <View style={styles.quickStat}>
            <Text style={styles.quickStatValue}>{credits.length}</Text>
            <Text style={styles.quickStatLabel}>Total crédits</Text>
          </View>
          <View style={styles.quickStatDivider} />
          <View style={styles.quickStat}>
            <Text style={styles.quickStatValue}>{totalAmount.toLocaleString()} Gdes</Text>
            <Text style={styles.quickStatLabel}>Montant total</Text>
          </View>
          <View style={styles.quickStatDivider} />
          <View style={styles.quickStat}>
            <Text style={styles.quickStatValue}>{totalRemaining.toLocaleString()} Gdes</Text>
            <Text style={styles.quickStatLabel}>Reste à payer</Text>
          </View>
        </View>
      </LinearGradient>

      <FlatList
        data={credits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadCredits();
            }}
            colors={["#F59E0B"]}
            tintColor="#F59E0B"
          />
        }
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Aucun crédit enregistré</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#1E3A5F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 10,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E0E7FF',
    marginTop: 2,
  },
  quickStats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    padding: 16,
  },
  quickStat: {
    flex: 1,
    alignItems: 'center',
  },
  quickStatValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  quickStatLabel: {
    fontSize: 12,
    color: '#E0E7FF',
  },
  quickStatDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  listContent: { padding: 16, paddingTop: 8 },
  card: {
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardGradient: {
    padding: 18,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  product: {
    fontSize: 18,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 4,
  },
  quantity: {
    fontSize: 13,
    color: "#6B7280",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  amountsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 12,
  },
  amountBox: {
    alignItems: "center",
    flex: 1,
  },
  amountLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#374151",
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressFill: {
    height: "100%",
    borderRadius: 10,
  },
  progressText: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "right",
  },
  pdfButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF7ED",
    borderRadius: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  pdfButtonText: {
    color: "#F59E0B",
    fontWeight: "600",
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: "center",
    marginTop: 80,
  },
  emptyText: {
    marginTop: 12,
    color: "#9CA3AF",
    fontSize: 16,
  },
});