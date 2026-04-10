// User Model
export class User {
  constructor(data) {
    this.id = data.id || data._id;
    this.email = data.email;
    this.name = data.name;
    this.address = data.address;
    this.phone = data.phone;
    this.userType = data.userType;
    this.companyId = data.companyId;
    this.companyName = data.companyName;
  }

  static fromJson(json) {
    return new User(json);
  }

  toJson() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      address: this.address,
      phone: this.phone,
      userType: this.userType,
      companyId: this.companyId,
      companyName: this.companyName
    };
  }
}
