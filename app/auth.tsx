import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { Image as ExpoImage } from 'expo-image';
import { useUser } from '@/contexts/UserContext';
import { useLanguage } from '@/contexts/LanguageContext';

type AuthStep = 'input' | 'otp';

export default function AuthScreen() {
  const [step, setStep] = useState<AuthStep>('input');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useUser();
  const { language } = useLanguage();
  const router = useRouter();
  
  const otpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  useEffect(() => {
    if (step === 'otp' && timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [step, timer]);

  const isEmail = (input: string) => /\S+@\S+\.\S+/.test(input);
  const isPhone = (input: string) => /^\+?[\d\s-()]+$/.test(input);

  const handleContinue = async () => {
    if (!emailOrPhone.trim()) {
      Alert.alert('Error', 'Please enter your email or phone number');
      return;
    }

    if (!isEmail(emailOrPhone) && !isPhone(emailOrPhone)) {
      Alert.alert('Error', 'Please enter a valid email or phone number');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setStep('otp');
      setTimer(60);
      setCanResend(false);
      setIsLoading(false);
      otpRefs[0].current?.focus();
    }, 500);
  };

  const handleOtpChange = (value: string, index: number) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 3) {
      otpRefs[index + 1].current?.focus();
    }

    if (newOtp.every((digit) => digit !== '')) {
      verifyOtp(newOtp.join(''));
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const verifyOtp = async (code: string) => {
    setIsLoading(true);
    setTimeout(async () => {
      if (code === '1234') {
        const userData = {
          name: emailOrPhone.includes('@') ? emailOrPhone.split('@')[0] : 'User',
          email: emailOrPhone.includes('@') ? emailOrPhone : `${emailOrPhone}@phone.com`,
        };
        await login(userData);
        router.replace('/(tabs)/(home)/home' as any);
      } else {
        Alert.alert('Error', 'Invalid OTP. Demo code is 1234');
        setOtp(['', '', '', '']);
        otpRefs[0].current?.focus();
      }
      setIsLoading(false);
    }, 500);
  };

  const handleResendOtp = () => {
    if (!canResend) return;
    
    setTimer(60);
    setCanResend(false);
    setOtp(['', '', '', '']);
    otpRefs[0].current?.focus();
    Alert.alert('Success', 'OTP has been resent');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <ExpoImage
                source={{ uri: 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/njr2xtzhc1tnv5ugwukj4' }}
                style={styles.logoImage}
                contentFit="contain"
              />
            </View>
            <Text style={styles.title}>
              {step === 'input' ? (language === 'mn' ? 'Таны хүссэн ресторан Eatly-д' : 'Welcome to Eatly') : (language === 'mn' ? 'Кодоо баталгаажуулна уу' : 'Verify your code')}
            </Text>
            {step === 'otp' && (
              <Text style={styles.subtitle}>
                {language === 'mn' ? `${emailOrPhone} руу илгээсэн 4 оронтой кодыг оруулна уу` : `Enter the 4-digit code sent to ${emailOrPhone}`}
              </Text>
            )}
          </View>

          {step === 'input' ? (
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder={language === 'mn' ? 'Имэйл эсвэл утасны дугаар' : 'Email or Phone Number'}
                placeholderTextColor="#666"
                value={emailOrPhone}
                onChangeText={setEmailOrPhone}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
              />

              <TouchableOpacity
                style={[styles.button, isLoading && styles.buttonDisabled]}
                onPress={handleContinue}
                disabled={isLoading}
              >
                <Text style={styles.buttonText}>
                  {isLoading ? (language === 'mn' ? 'Түр хүлээнэ үү...' : 'Please wait...') : (language === 'mn' ? 'Үргэлжлүүлэх' : 'Continue')}
                </Text>
                <ArrowRight size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.form}>
              <View style={styles.otpContainer}>
                {otp.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={otpRefs[index]}
                    style={[styles.otpInput, digit && styles.otpInputFilled]}
                    value={digit}
                    onChangeText={(value) => handleOtpChange(value, index)}
                    onKeyPress={(e) => handleOtpKeyPress(e, index)}
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                  />
                ))}
              </View>

              <View style={styles.timerContainer}>
                {canResend ? (
                  <TouchableOpacity onPress={handleResendOtp}>
                    <Text style={styles.resendText}>Resend Code</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.timerText}>
                    Resend code in {timer}s
                  </Text>
                )}
              </View>

              <TouchableOpacity
                style={styles.backButton}
                onPress={() => {
                  setStep('input');
                  setOtp(['', '', '', '']);
                }}
              >
                <Text style={styles.backButtonText}>Change email/phone</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={styles.hint}>
            Demo: Use OTP code &quot;1234&quot; to login
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F1419',
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center' as const,
    padding: 24,
  },
  header: {
    alignItems: 'center' as const,
    marginBottom: 48,
  },
  iconContainer: {
    width: 100,
    height: 100,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 24,
  },
  logoImage: {
    width: 100,
    height: 100,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center' as const,
  },
  subtitle: {
    fontSize: 15,
    color: '#999',
    textAlign: 'center' as const,
    paddingHorizontal: 20,
    lineHeight: 22,
  },
  form: {
    gap: 16,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#333',
  },
  button: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  otpContainer: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 12,
  },
  otpInput: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#333',
    fontSize: 24,
    fontWeight: '600' as const,
    textAlign: 'center' as const,
    color: '#fff',
  },
  otpInputFilled: {
    borderColor: '#FF6B35',
    backgroundColor: '#2a1a15',
  },
  timerContainer: {
    alignItems: 'center' as const,
    marginTop: 8,
  },
  timerText: {
    fontSize: 14,
    color: '#999',
  },
  resendText: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '600' as const,
  },
  backButton: {
    alignItems: 'center' as const,
    padding: 12,
  },
  backButtonText: {
    fontSize: 14,
    color: '#999',
    fontWeight: '500' as const,
  },
  hint: {
    marginTop: 32,
    textAlign: 'center' as const,
    fontSize: 13,
    color: '#999',
  },
});
