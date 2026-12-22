import React from 'react';
import { sameDeps } from '../utils/sameDeps.js';

/**
 * Draws `render()` again only when something in `deps` changes, however often
 * the component around it renders. For a large part of a component that has
 * other, unrelated state: a tap that opens a dialog shouldn't redraw a whole
 * month behind it. List everything `render` reads, as for useMemo.
 */
const StableView = React.memo(({ render }) => render(), (prev, next) => sameDeps(prev.deps, next.deps));

export default StableView;
