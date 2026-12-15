import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { Notice as NoticeData } from '@/hooks/useChanges';

/** The colored edge for each kind of message. */
const EDGE = { success: colors.ok, error: colors.bad, info: colors.ink };

type NoticeProps = {
  notice: NoticeData | null;
  /** Shows a × that takes the message away. */
  onClose?: () => void;
};

/**
 * A message after something was sent, like the CRUD app's Alert:
 * a thin black line around it, and a thick edge on the left
 * (green when it worked, red when it didn't).
 *
 * The box around it is always there (empty when there's no message), with role="status",
 * so screen readers read out each new message as soon as it shows.
 */
export default function Notice({ notice, onClose }: NoticeProps) {
  return (
    // While it's empty it's taken out of the layout (position: absolute),
    // so it doesn't add a gap to the form, but screen readers still know it's there.
    <View role="status" aria-live="polite" style={notice ? undefined : styles.empty}>
      {notice ? (
        <View style={[styles.box, { borderLeftColor: EDGE[notice.type] }]}>
          <View style={styles.texts}>
            <Text style={styles.text}>{notice.text}</Text>
            {notice.fields?.length ? (
              <View role="list" style={styles.fields}>
                {notice.fields.map(line => (
                  <Text key={line} role="listitem" style={styles.text}>
                    {`• ${line}`}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
          {onClose ? (
            <Pressable
              role="button"
              aria-label="Close message"
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
            >
              {({ pressed }) => <Text style={[styles.closeText, pressed && styles.closeTextPressed]}>×</Text>}
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    position: 'absolute',
  },
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 6,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  texts: {
    flex: 1,
    gap: 4,
  },
  text: {
    fontFamily: fonts.text,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  fields: {
    gap: 2,
  },
  close: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePressed: {
    backgroundColor: colors.ink,
  },
  closeText: {
    fontFamily: fonts.ui,
    fontSize: 22,
    lineHeight: 24,
    color: colors.ink,
  },
  closeTextPressed: {
    color: colors.paper,
  },
});
