import React, { Component } from 'react';
import axios from 'axios';

export default class Balance extends Component {
  constructor(props) {
    super(props);

    this.seconds = Number(process.env.REACT_APP_UPDATE_INTERVAL) || 10;
    this.request = 0;

    this.state = {
      address: props.address,
      balance: 0,
      seconds: this.seconds,
      isUpdating: false
    }
  }

  componentDidUpdate(prevProps) {
    if (this.props.address !== prevProps.address) {
      this.stopCounting();
      clearTimeout(this.pending);
      this.request++;
      const address = this.props.address;
      this.setState({address, balance: 0, isUpdating: false, seconds: this.seconds});
      if (address) {
        this.pending = setTimeout(() => this.updateBalance(), 500);
      }
    }
  }

  updateBalance() {
    this.stopCounting();
    const address = this.props.address;
    if (!address) return;
    const request = ++this.request;
    this.setState({isUpdating: true});

    const host = process.env.REACT_APP_BACKEND_HOST;
    const port = process.env.REACT_APP_BACKEND_PORT;
    const url = host + ':' + port + '/api/getBalance?address=' + encodeURIComponent(address);
    const finish = (values, message) => {
      if (request !== this.request) return;
      this.setState({...values, isUpdating: false, seconds: this.seconds});
      this.startCounting();
      if (message) this.props.onUpdateMessage(message);
    };

    return axios.get(url).then(
      ({data}) => {
        if (data && data.success && data.data != null) {
          finish({balance: data.data}, data.message);
        } else {
          finish({}, (data && data.message) || 'Could not refresh balance');
        }
      },
      () => finish({}, 'Could not refresh balance')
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
      this.updateBalance();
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
      message = <p className="text-info">Update balance in { this.state.seconds } second(s).</p>;
    } else if (this.state.address !== '') {
      message = <p className="text-info">Updating balance...</p>;
    } else {
      message = '';
    }

    return (
      <div className="accordion" id="balanceAccordion">
        <div className="card">
          <div className="card-header" id="balanceHeading">
            <h5 className="mb-0">
              <button className="btn btn-link" type="button" data-toggle="collapse" data-target="#balanceCollapse" aria-expanded="true" aria-controls="balanceCollapse">
                Balance
              </button>
            </h5>
          </div>

          <div id="balanceCollapse" className="collapse show" aria-labelledby="balanceHeading" data-parent="#balanceAccordion">
            <div className="card-body">
              <p>{this.state.balance} ETH</p>
              {message}
            </div>
          </div>
        </div>
      </div>
    )
  }
}
