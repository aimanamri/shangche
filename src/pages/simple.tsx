import { PageHead } from '../ui/parts';

/** Screen for an address that does not exist. */
export const Missing = () => <div class="content focus"><PageHead title="This station does not exist" back={['', 'Your line']} /><p>The link is old or has a mistake. Go back to the line and pick a station.</p></div>;
