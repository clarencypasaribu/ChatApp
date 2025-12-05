// screens/ChatScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Image,
  Alert,
  TouchableOpacity,
  SafeAreaView,
  Pressable,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  auth,
  messagesCollection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  signOut,
} from "../firebase";
import { launchImageLibrary } from "react-native-image-picker";

type MessageType = {
  id: string;
  text: string;
  user: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
  imageUrl?: string | null; // legacy jika sudah pernah pakai Storage
  imageBase64?: string | null;
  imageMimeType?: string | null;
};

const LOCAL_KEY = "chatHistory";

export default function ChatScreen() {
  const currentUser = auth.currentUser;
  const displayName = currentUser?.displayName || currentUser?.email || "Anon";

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);

  // Load history dari local storage supaya list tidak kosong saat offline/awal buka
  const loadLocalMessages = async () => {
    try {
      const str = await AsyncStorage.getItem(LOCAL_KEY);
      if (str) {
        const parsed: MessageType[] = JSON.parse(str);
        setMessages(parsed);
      }
    } catch (e) {
      console.log("Error load local messages", e);
    }
  };

  // Simpan history ke local storage
  const saveLocalMessages = async (msgs: MessageType[]) => {
    try {
      await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(msgs));
    } catch (e) {
      console.log("Error save local messages", e);
    }
  };

  useEffect(() => {
    loadLocalMessages(); // tampilkan dulu yang ada di local

    const q = query(messagesCollection, orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const list: MessageType[] = [];
      snapshot.forEach((doc) => {
        list.push({
          id: doc.id,
          ...(doc.data() as Omit<MessageType, "id">),
        });
      });
      setMessages(list);
      saveLocalMessages(list); // setiap ada update dari server, simpan ke local
    });

    return () => unsub();
  }, []);

  const handlePickImage = async () => {
    const result = await launchImageLibrary({
      mediaType: "photo",
      quality: 0.4, // kompres supaya muat di Firestore (limit 1MB per dokumen)
      includeBase64: true,
    });

    if (result.didCancel) return;
    const asset = result.assets?.[0];
    if (!asset) return;

    if (asset.base64 && asset.base64.length > 900_000) {
      Alert.alert("Gambar terlalu besar", "Turunkan kualitas atau pilih gambar lain.");
      return;
    }

    setImageUri(asset.uri || null);
    setImageBase64(asset.base64 || null);
    setImageMimeType(asset.type || "image/jpeg");
  };

  const sendMessage = async () => {
    if (!message.trim() && !imageBase64) return;

    try {
      await addDoc(messagesCollection, {
        text: message.trim(),
        user: displayName,
        imageBase64: imageBase64 || null,
        imageMimeType: imageMimeType || null,
        imageUrl: null, // konsisten tidak pakai Storage
        createdAt: serverTimestamp(),
      });

      setMessage("");
      setImageUri(null);
      setImageBase64(null);
      setImageMimeType(null);
    } catch (e: any) {
      Alert.alert("Gagal mengirim", e.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const renderItem = ({ item }: { item: MessageType }) => {
    const isMe = item.user === displayName;
    const imgSource = item.imageBase64
      ? { uri: `data:${item.imageMimeType || "image/jpeg"};base64,${item.imageBase64}` }
      : item.imageUrl
      ? { uri: item.imageUrl }
      : null;

    return (
      <View
        style={[
          styles.msgBox,
          isMe ? styles.myMsg : styles.otherMsg,
        ]}
      >
        <Text style={styles.sender}>{item.user}</Text>
        {item.text ? (
          <Text style={[styles.bodyText, { marginBottom: imgSource ? 6 : 0 }]}>
            {item.text}
          </Text>
        ) : null}
        {imgSource ? (
          <Image
            source={imgSource}
            style={{ width: 180, height: 180, borderRadius: 8 }}
          />
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerLabel}>Sedang login sebagai</Text>
            <Text style={styles.headerText}>{displayName}</Text>
          </View>
          <Pressable style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </View>

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
        />

        {imageUri && (
          <View style={styles.previewBox}>
            <Image
              source={{ uri: imageUri }}
              style={{ width: 72, height: 72, borderRadius: 8 }}
            />
            <TouchableOpacity
              onPress={() => {
                setImageUri(null);
                setImageBase64(null);
                setImageMimeType(null);
              }}
            >
              <Text style={styles.removeText}>Hapus</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputRow}>
          <TouchableOpacity style={styles.imageButton} onPress={handlePickImage}>
            <Text style={styles.icon}>📷</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder="Ketik pesan..."
            placeholderTextColor="#9fb0c8"
            value={message}
            onChangeText={setMessage}
          />
          <Pressable style={styles.sendBtn} onPress={sendMessage}>
            <Text style={styles.sendText}>Kirim</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1626" },
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "#1d2740",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0f1524",
  },
  headerLabel: { color: "#7f90ad", fontSize: 12 },
  headerText: { fontWeight: "700", color: "#e9eef7", fontSize: 16 },
  logoutBtn: {
    backgroundColor: "#26314d",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  logoutText: { color: "#e9eef7", fontWeight: "600" },
  listContent: { padding: 12, paddingBottom: 110 },
  msgBox: {
    padding: 12,
    marginVertical: 6,
    borderRadius: 12,
    maxWidth: "80%",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  myMsg: {
    backgroundColor: "#1e90ff33",
    alignSelf: "flex-end",
  },
  otherMsg: {
    backgroundColor: "#1b2338",
    alignSelf: "flex-start",
  },
  sender: {
    fontWeight: "bold",
    marginBottom: 4,
    fontSize: 12,
    color: "#8fa7c7",
  },
  bodyText: { color: "#f5f7ff" },
  inputRow: {
    flexDirection: "row",
    padding: 12,
    borderTopWidth: 1,
    borderColor: "#1d2740",
    alignItems: "center",
    backgroundColor: "#0f1524",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    marginHorizontal: 8,
    padding: 12,
    borderRadius: 12,
    borderColor: "#26314d",
    color: "#e9eef7",
    backgroundColor: "#0f1626",
  },
  imageButton: {
    borderWidth: 1,
    borderColor: "#26314d",
    borderRadius: 12,
    padding: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f1626",
  },
  previewBox: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  removeText: { marginLeft: 12, color: "#ff6b6b", fontWeight: "600" },
  icon: { fontSize: 16 },
  sendBtn: {
    backgroundColor: "#28a7ff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  sendText: { color: "#0f1626", fontWeight: "700" },
});
