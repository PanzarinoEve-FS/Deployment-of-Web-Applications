import { StackActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { tokenExpiresAt, useAuth, type ProfileChanges, type User } from '@/auth/AuthProvider';
import Facts from '@/components/cards/Facts';
import FormButton from '@/components/forms/FormButton';
import { FormActions } from '@/components/forms/FormActions';
import FormPage from '@/components/forms/FormPage';
import TextField from '@/components/forms/TextField';
import Heading from '@/components/Heading';
import Notice from '@/components/Notice';
import { Loading } from '@/components/Status';
import { colors, fonts } from '@/constants/theme';
import type { Notice as NoticeData } from '@/hooks/useChanges';
import type { RootStackParamList } from '@/navigation/routes';
import { confirmDelete } from '@/utils/confirm';
import { initials } from '@/utils/format';
import { errorText } from '@/utils/request';
import { checkUser, isValid, serverFieldErrors, type FieldErrors, type UserForm } from '@/utils/validation';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

/** The fields Save compares with the account, to send only the ones that changed. */
const FIELDS = ['fname', 'lname', 'email', 'username'] as const;

/**
 * Your account, like the CRUD app's Profile page.
 * - Edit profile: PUT /users/<id> with only the fields that changed.
 * - Delete account: asks first, then DELETE /users/<id>, and logs out.
 * - Log out: forgets the login on this phone (or browser).
 *
 * It needs a login. Without one, Log in takes its place, and comes back here after.
 */
export default function ProfileScreen({ navigation, route }: Props) {
  const { status, user } = useAuth();

  useEffect(() => {
    if (status === 'guest') navigation.dispatch(StackActions.replace('Login', { from: 'Profile' }));
  }, [status, navigation]);

  if (status !== 'authenticated' || !user) {
    return (
      <FormPage title="Profile">
        <Loading message="Checking your login…" />
      </FormPage>
    );
  }
  return <Account user={user} welcome={Boolean(route.params?.welcome)} />;
}

function Account({ user, welcome }: { user: User; welcome: boolean }) {
  const { token, updateProfile, deleteAccount, logout } = useAuth();
  const { width } = useWindowDimensions();
  const [message, setMessage] = useState<NoticeData | null>(
    welcome ? { type: 'success', text: `Welcome, ${user.fname}! Your account is ready.` } : null,
  );
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<UserForm>({ ...user, password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState<'saving' | 'deleting' | null>(null);

  const expiresAt = token ? tokenExpiresAt(token) : null;

  const startEditing = () => {
    setForm({
      fname: user.fname,
      lname: user.lname,
      email: user.email,
      username: user.username,
      password: '',
      confirmPassword: '',
    });
    setErrors({});
    setMessage(null);
    setEditing(true);
  };

  // Changing a field takes its red message away.
  const set = (field: keyof UserForm, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => {
      const { [field]: _gone, ...rest } = current;
      return rest;
    });
  };

  const save = async () => {
    const found = checkUser(form, { passwordRequired: false });
    setErrors(found);
    if (!isValid(found)) return;

    // Only the fields that changed are sent. An empty password keeps the old one.
    const changes: ProfileChanges = {};
    for (const field of FIELDS) {
      const value = form[field].trim();
      if (value !== (user[field] ?? '')) changes[field] = value;
    }
    if (form.password) changes.password = form.password;
    if (Object.keys(changes).length === 0) {
      setEditing(false);
      setMessage({ type: 'info', text: 'Nothing changed.' });
      return;
    }

    setBusy('saving');
    try {
      const result = await updateProfile(changes);
      if (result.ok) {
        setEditing(false);
        setMessage({ type: 'success', text: 'Your profile was saved.' });
      } else {
        setErrors(serverFieldErrors(result.errors));
        setMessage({ type: 'error', text: result.message || `The server answered with ${result.status}` });
      }
    } catch (problem) {
      setMessage({ type: 'error', text: errorText(problem) });
    }
    setBusy(null);
  };

  const remove = async () => {
    const sure = await confirmDelete('Delete your account?', "Delete your account? This can't be undone.");
    if (!sure) return;
    setBusy('deleting');
    try {
      // When it works, the login ends, and Log in takes this screen's place.
      const result = await deleteAccount();
      if (!result.ok)
        setMessage({ type: 'error', text: result.message || `The server answered with ${result.status}` });
    } catch (problem) {
      setMessage({ type: 'error', text: errorText(problem) });
    }
    setBusy(null);
  };

  const wide = width >= 480;

  return (
    <FormPage title="Profile">
      <Notice notice={message} onClose={() => setMessage(null)} />

      {/* The account: initials in a circle, the name, and the username. */}
      <View role="region" aria-label="Your account" style={styles.card}>
        <View style={styles.top}>
          <View aria-hidden style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user)}</Text>
          </View>
          <View style={styles.names}>
            <Heading level={2}>
              {user.fname} {user.lname}
            </Heading>
            <Text style={styles.text}>@{user.username}</Text>
          </View>
        </View>

        {editing ? (
          <View style={styles.form}>
            <View style={wide ? styles.row : styles.form}>
              <View style={wide ? styles.half : undefined}>
                <TextField
                  label="First name"
                  error={errors.fname}
                  value={form.fname}
                  onChangeText={value => set('fname', value)}
                />
              </View>
              <View style={wide ? styles.half : undefined}>
                <TextField
                  label="Last name"
                  error={errors.lname}
                  value={form.lname}
                  onChangeText={value => set('lname', value)}
                />
              </View>
            </View>
            <TextField
              label="Email"
              error={errors.email}
              value={form.email}
              onChangeText={value => set('email', value)}
              keyboardType="email-address"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextField
              label="Username"
              error={errors.username}
              value={form.username}
              onChangeText={value => set('username', value)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextField
              label="New password"
              hint="Leave it empty to keep your password"
              error={errors.password}
              value={form.password}
              onChangeText={value => set('password', value)}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
            />
            {/* Only asked for once a new password is typed. */}
            {form.password ? (
              <TextField
                label="Confirm new password"
                error={errors.confirmPassword}
                value={form.confirmPassword}
                onChangeText={value => set('confirmPassword', value)}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
              />
            ) : null}
            <FormActions>
              <FormButton label={busy === 'saving' ? 'Saving…' : 'Save'} onPress={save} disabled={busy !== null} />
              <FormButton
                label="Cancel"
                variant="secondary"
                onPress={() => setEditing(false)}
                disabled={busy !== null}
                needsInternet={false}
              />
            </FormActions>
          </View>
        ) : (
          <View style={styles.form}>
            <Facts
              labelWidth={112}
              items={[
                ['Email', user.email],
                ['User ID', user.id],
                ['Logged in until', expiresAt ? new Date(expiresAt).toLocaleString() : undefined],
              ]}
            />
            <FormActions>
              <FormButton label="Edit profile" onPress={startEditing} disabled={busy !== null} />
              <FormButton label="Log out" variant="secondary" onPress={() => logout()} needsInternet={false} />
              <FormButton
                label={busy === 'deleting' ? 'Deleting…' : 'Delete account'}
                variant="danger"
                onPress={remove}
                disabled={busy !== null}
              />
            </FormActions>
          </View>
        )}
      </View>

      {/* What each button sends, like the CRUD app's info box. */}
      <View role="region" aria-label="How this page talks to the server" style={styles.info}>
        <Heading level={2}>How this page talks to the server</Heading>
        <View role="list" style={styles.list}>
          <Text role="listitem" style={styles.text}>
            <Text style={styles.code}>GET /auth/me</Text> checks your login when the app opens
          </Text>
          <Text role="listitem" style={styles.text}>
            <Text style={styles.code}>PUT /users/{user.id}</Text> saves your changes (only the fields that changed)
          </Text>
          <Text role="listitem" style={styles.text}>
            <Text style={styles.code}>DELETE /users/{user.id}</Text> deletes your account
          </Text>
        </View>
        <Text style={styles.text}>
          Both need your login token, and the server only lets you change your own account.
        </Text>
      </View>
    </FormPage>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.ink,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  // A black circle with white initials.
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  avatarText: {
    fontFamily: fonts.ui,
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.paper,
  },
  names: {
    flex: 1,
    gap: 2,
  },
  form: {
    gap: 20,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  info: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.ink,
    borderStyle: 'dashed',
  },
  list: {
    gap: 4,
  },
  text: {
    fontFamily: fonts.text,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  code: {
    fontFamily: fonts.code,
    fontSize: 14,
    fontWeight: '700',
  },
});
