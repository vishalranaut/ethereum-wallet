import React, { Component } from 'react';
import Transaction from './Transaction';
import axios from 'axios';

export default class Transactions extends Component {
  constructor(props) {
    super(props);

    this.seconds = Number(process.env.REACT_APP_UPDATE_INTERVAL) || 10;
    this.request = 0;

    this.state = {
      address: props.address,
      seconds: this.seconds,
      isUpdating: false,
      transactions: []
    }
  }

  componentDidUpdate(prevProps) {
    if (this.props.address !== prevProps.address) {
      this.stopCounting();
      clearTimeout(this.pending);
      this.request++;
      const address = this.props.address;
      this.setState({address, transactions: [], isUpdating: false, seconds: this.seconds});
      if (address) {
        this.pending = setTimeout(() => this.updateTransactions(), 500);
      }
    }
  }

  updateTransactions() {
    this.stopCounting();
    const address = this.props.address;
    if (!address) return;
    const request = ++this.request;
    this.setState({isUpdating: true});

    const host = process.env.REACT_APP_BACKEND_HOST;
    const port = process.env.REACT_APP_BACKEND_PORT;
    const url = host + ':' + port + '/api/getTransactions?address=' + encodeURIComponent(address);
    const finish = (values, message) => {
      if (request !== this.request) return;
      this.setState({...values, isUpdating: false, seconds: this.seconds});
      this.startCounting();
      if (message) this.props.onUpdateMessage(message);
    };

    return axios.get(url).then(
      ({data}) => {
        if (data && data.success && data.data != null) {
          finish({transactions: data.data}, data.message);
        } else {
          finish({}, (data && data.message) || 'Could not refresh transactions');
        }
      },
      () => finish({}, 'Could not refresh transactions')
    );
  }

  tick() {
    let currentSeconds = this.state.seconds;
    let seconds;

    if (currentSeconds > 1) {
      seconds = currentSeconds - 1;

      this.setState({
        seconds: seconds
      });
    } else {
      this.updateTransactions();
    }
  }

  startCounting() {
    this.interval = setInterval(() => this.tick(), 1000);
  }

  stopCounting() {
    clearInterval(this.interval);
  }

  componentDidMount() {
    if (this.state.address !== '') {
      this.startCounting();
    }
  }

  componentWillUnmount() {
    this.request++;
    clearTimeout(this.pending);
    this.stopCounting();
  }

  render() {
    let message;

    if (this.state.address !== '' && !this.state.isUpdating) {
      message = <p className="text-info">Update transactions in { this.state.seconds } second(s).</p>;
    } else if (this.state.address !== '') {
      message = <p className="text-info">Updating transactions...</p>;
    } else {
      message = '';
    }

    let transactions = this.state.transactions.map((t) =>
      <Transaction
        key={t.hash}
        hash={t.hash}
        type={t.type}
        partner={t.partner}
        amount={t.amount}
        created={t.created}></Transaction>
    );

    return (
      <div className="accordion" id="transactionAccordion">
        <div className="card">
          <div className="card-header" id="transactionHeading">
            <h5 className="mb-0">
              <button className="btn btn-link" type="button" data-toggle="collapse" data-target="#transactionCollapse" aria-expanded="true" aria-controls="transactionCollapse">
                Transactions
              </button>
            </h5>
          </div>

          <div id="transactionCollapse" className="collapse show" aria-labelledby="transactionHeading" data-parent="#transactionAccordion">
            <div className="card-body">
              <ul>{transactions}</ul>
              {message}
            </div>
          </div>
        </div>
      </div>

    )
  }
}
