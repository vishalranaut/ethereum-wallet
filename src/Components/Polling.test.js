import axios from 'axios';
import Balance from './Balance';
import Transactions from './Transactions';

jest.mock('axios');

function fixture(View) {
  const view = new View({address: 'test-address', onUpdateMessage: jest.fn()});
  view.setState = patch => Object.assign(view.state, patch);
  view.startCounting = jest.fn();
  return view;
}

test('a zero balance replaces the previous value', async () => {
  const view = fixture(Balance);
  view.state.balance = 5;
  axios.get.mockResolvedValueOnce({data: {success: true, data: 0}});
  await view.updateBalance();
  expect(view.state.balance).toBe(0);
  expect(view.state.isUpdating).toBe(false);
  expect(view.startCounting).toHaveBeenCalledTimes(1);
});

test('a failed request resumes the transaction countdown', async () => {
  const view = fixture(Transactions);
  axios.get.mockRejectedValueOnce(new Error('offline'));
  await view.updateTransactions();
  expect(view.state.isUpdating).toBe(false);
  expect(view.startCounting).toHaveBeenCalledTimes(1);
});

test('a response after unmount cannot restart polling', async () => {
  const view = fixture(Balance);
  axios.get.mockResolvedValueOnce({data: {success: true, data: 7}});
  const pending = view.updateBalance();
  view.componentWillUnmount();
  await pending;
  expect(view.startCounting).not.toHaveBeenCalled();
});
