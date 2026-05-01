package main

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"net"

	_ "github.com/lib/pq"
	"google.golang.org/grpc"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	pb "grpc_animals/gen"
)

type server struct {
	pb.UnimplementedAnimalServiceServer
	db *sql.DB
}

func connectDB() (*sql.DB, error) {
	connStr := "postgresql://postgres:postgres@localhost:5432/animals?sslmode=disable"
	return sql.Open("postgres", connStr)
}

func (s *server) CreateAnimal(ctx context.Context, req *pb.CreateAnimalRequest) (*pb.AnimalResponse, error) {
	var id int32
	query := `INSERT INTO animal (name, species, breed) VALUES ($1, $2, $3) RETURNING id`

	err := s.db.QueryRowContext(ctx, query, req.Name, req.Species, req.Breed).Scan(&id)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al crear animal: %v", err)
	}

	return &pb.AnimalResponse{
		Animal: &pb.Animal{
			Id:      id,
			Name:    req.Name,
			Species: req.Species,
			Breed:   req.Breed,
		},
	}, nil
}

func (s *server) GetAnimal(ctx context.Context, req *pb.GetAnimalRequest) (*pb.AnimalResponse, error) {
	query := `SELECT id, name, species, breed FROM animal WHERE id = $1`

	var animal pb.Animal
	err := s.db.QueryRowContext(ctx, query, req.Id).Scan(
		&animal.Id, &animal.Name, &animal.Species, &animal.Breed,
	)

	if err == sql.ErrNoRows {
		return nil, status.Errorf(codes.NotFound, "Animal con ID %d no encontrado", req.Id)
	}
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al obtener animal: %v", err)
	}

	return &pb.AnimalResponse{Animal: &animal}, nil
}

func (s *server) ListAnimals(ctx context.Context, req *pb.ListAnimalsRequest) (*pb.ListAnimalsResponse, error) {
	query := `SELECT id, name, species, breed FROM animal ORDER BY id`

	rows, err := s.db.QueryContext(ctx, query)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al listar animales: %v", err)
	}
	defer rows.Close()

	var animals []*pb.Animal
	for rows.Next() {
		var animal pb.Animal
		err := rows.Scan(&animal.Id, &animal.Name, &animal.Species, &animal.Breed)
		if err != nil {
			return nil, status.Errorf(codes.Internal, "Error al escanear animal: %v", err)
		}
		animals = append(animals, &animal)
	}

	var total int32
	err = s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM animal").Scan(&total)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al contar animales: %v", err)
	}

	return &pb.ListAnimalsResponse{
		Animals:    animals,
		TotalCount: total,
	}, nil
}

func (s *server) UpdateAnimal(ctx context.Context, req *pb.UpdateAnimalRequest) (*pb.AnimalResponse, error) {
	var exists bool
	err := s.db.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM animal WHERE id = $1)", req.Id).Scan(&exists)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al verificar animal: %v", err)
	}
	if !exists {
		return nil, status.Errorf(codes.NotFound, "Animal con ID %d no encontrado", req.Id)
	}

	query := `UPDATE animal SET name = $1, species = $2, breed = $3 WHERE id = $4`
	_, err = s.db.ExecContext(ctx, query, req.Name, req.Species, req.Breed, req.Id)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al actualizar animal: %v", err)
	}

	return &pb.AnimalResponse{
		Animal: &pb.Animal{
			Id:      req.Id,
			Name:    req.Name,
			Species: req.Species,
			Breed:   req.Breed,
		},
	}, nil
}

func (s *server) DeleteAnimal(ctx context.Context, req *pb.DeleteAnimalRequest) (*pb.DeleteAnimalResponse, error) {
	var exists bool
	err := s.db.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM animal WHERE id = $1)", req.Id).Scan(&exists)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al verificar animal: %v", err)
	}
	if !exists {
		return &pb.DeleteAnimalResponse{
			Success: false,
			Message: fmt.Sprintf("Animal con ID %d no encontrado", req.Id),
		}, nil
	}

	query := `DELETE FROM animal WHERE id = $1`
	_, err = s.db.ExecContext(ctx, query, req.Id)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "Error al eliminar animal: %v", err)
	}

	return &pb.DeleteAnimalResponse{
		Success: true,
		Message: fmt.Sprintf("Animal con ID %d eliminado correctamente", req.Id),
	}, nil
}

func main() {
	db, err := connectDB()
	if err != nil {
		log.Fatalf("Error conectando a BD: %v", err)
	}
	defer db.Close()

	err = db.Ping()
	if err != nil {
		log.Fatalf("Error al hacer ping a BD: %v", err)
	}
	log.Println("Conectado a PostgreSQL correctamente")

	lis, err := net.Listen("tcp", ":50051")
	if err != nil {
		log.Fatalf("Error al escuchar: %v", err)
	}

	s := grpc.NewServer()
	pb.RegisterAnimalServiceServer(s, &server{db: db})

	log.Println("Servidor de AnimalCRUD escuchando en :50051")
	if err := s.Serve(lis); err != nil {
		log.Fatalf("Error al servir: %v", err)
	}
}
