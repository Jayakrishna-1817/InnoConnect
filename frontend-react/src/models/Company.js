// Company Model
export class Company {
  constructor(data) {
    this.id = data.id || data._id;
    this.name = data.name;
    this.email = data.email;
    this.address = data.address;
    this.phone = data.phone;
  }

  static fromJson(json) {
    return new Company(json);
  }

  toJson() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      address: this.address,
      phone: this.phone
    };
  }
}
