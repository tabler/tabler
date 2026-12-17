import type { ComponentMeta } from '../lib/component-meta'

export const otpInputMeta = {
  component: 'OtpInput',
  whenNotToUse: [],
  aliases: ['verification code', 'PIN'],
  example: '<OtpInput length={6} groups={[3, 3]} size="lg" ariaLabel="Verification code" />',
} satisfies ComponentMeta
