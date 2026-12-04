// The entry the module runner imports. It accepts nothing, so an edit of
// `dep.js` has no HMR boundary and the runner does a full reload.
import './mod.js'
export { value } from './dep.js'
