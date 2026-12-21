import React from 'react';
import { FormGroup } from '@ds/components/Form';
import { SettingSwitch } from '@ds/components/SettingRows';
import { setShareUsage, useShareUsage } from '../lib/profile';

/** The usage analytics switch, the same in set-up and in Profile. Names match the Privacy Policy. */
export function ShareUsage() {
  const on = useShareUsage();
  return (
    <FormGroup title="Help improve Snoraire">
      <SettingSwitch icon="monitoring" title="Share usage analytics" detail="Never your recordings or scores" value={on} onChange={setShareUsage} />
    </FormGroup>
  );
}
