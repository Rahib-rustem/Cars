final class VehicleOption {
  const VehicleOption({required this.id, required this.name});

  final String id;
  final String name;

  @override
  bool operator ==(Object other) =>
      other is VehicleOption && other.id == id && other.name == name;

  @override
  int get hashCode => Object.hash(id, name);
}
